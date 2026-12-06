"""Browser regression: failed editor actions must be retryable.

Run after npm run build:
    python tests/editor-actions.test.py

Uses the real frontend bundle and simulated API responses; no database writes.
"""
import base64
import copy
import functools
import json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import unittest
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

ARTICLE_ID = '507f1f77bcf86cd799439011'
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZK0AAAAASUVORK5CYII=')
ARTICLE = {
    '_id': ARTICLE_ID, 'title': 'Original article', 'body': '<p>Original body</p>',
    'date': '2026-11-29T00:00:00.000Z',
    'author': {'_id': '507f191e810c19729de860ea', 'username': 'test62', 'nikname': 'Author'},
    'column': {'_id': '507f191e810c19729de860eb', 'name': 'Node'},
    'comments': [{
        '_id': '507f191e810c19729de860ec',
        'content': 'Existing comment',
        'date': '2026-11-29T00:00:00.000Z',
        'uid': {
            '_id': '507f191e810c19729de860ea',
            'username': 'Reader123',
            'nikname': '',
            'avatar': 'http://127.0.0.1:3000/users/missing-avatar.jpg'
        }
    }],
    'hit_num': 0, 'like_num': 0, 'comment_num': 1
}


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class EditorActionsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        directory = str(Path(__file__).resolve().parents[1] / 'dist')
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(QuietHandler, directory=directory))
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f'http://127.0.0.1:{cls.server.server_port}'
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def setUp(self):
        self.article = copy.deepcopy(ARTICLE)
        self.user = {**self.article['author'], 'email': 'old@example.com', 'signature': 'Old signature', 'avatar': ''}
        self.columns = [{
            '_id': ARTICLE['column']['_id'], 'name': 'Node', 'aids': [ARTICLE_ID],
            'uid': ARTICLE['author']['_id']
        }]
        self.requests = []
        self.column_queries = []
        self.article_queries = []
        self.errors = []
        self.context = self.browser.new_context()
        self.page = self.context.new_page()
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.add_init_script("localStorage.setItem('blog-stamp', JSON.stringify('browser-test-token'))")
        self.page.route('http://127.0.0.1:3000/**', self.api)
        self.page.goto(f'{self.base_url}/#/edit-article/{ARTICLE_ID}', wait_until='networkidle')
        self.title = self.page.locator('.blog-write--title')
        self.body = self.page.locator('.blog-write--wrap [contenteditable="true"]')
        self.save = self.page.locator('[data-router="editor/submit"]')
        self.clean = self.page.locator('[data-router="editor/clean"]')
        expect(self.title).to_have_value('Original article')
        expect(self.body).to_contain_text('Original body')

    def tearDown(self):
        print(f'{self._testMethodName}: hash={urlparse(self.page.url).fragment}, writes={self.requests}')
        self.context.close()

    def api(self, route):
        request = route.request
        path = urlparse(request.url).path
        method = request.method
        status = 200
        if method == 'OPTIONS':
            return route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'})
        if path == '/' and method == 'POST':
            data = self.article['author']
        elif path == '/user' and method == 'GET':
            data = {**self.user, 'articleCount': 1, 'columnCount': len(self.columns)}
        elif path == '/user' and method == 'PUT':
            self.requests.append(('profile', request.post_data_json))
            self.user.update(request.post_data_json)
            data = self.user
        elif path == '/api/rest/articles' and method == 'GET':
            query = parse_qs(urlparse(request.url).query)
            self.article_queries.append(query)
            articles = [self.article]
            if query.get('column') and self.article['column']['_id'] != query['column'][0]:
                articles = []
            if query.get('q'):
                keyword = query['q'][0].lower()
                articles = [article for article in articles if keyword in (article['title'] + article['body']).lower()]
            data = {'count': len(articles), 'list': articles}
        elif path == '/api/rest/columns' and method == 'GET':
            query = urlparse(request.url).query
            self.column_queries.append(query)
            owner_id = next((part.split('=', 1)[1] for part in query.split('&') if part.startswith('uid=')), None)
            columns = [column for column in self.columns if not owner_id or column.get('uid') == owner_id]
            data = {'count': len(columns), 'list': columns}
        elif path == '/api/rest/columns' and method == 'POST':
            self.requests.append(('column', request.post_data_json))
            created = {
                '_id': '507f191e810c19729de860ed',
                'name': request.post_data_json['name'],
                'aids': [],
                'uid': '507f191e810c19729de860ea'
            }
            self.columns.append(created)
            data = created
        elif path.startswith('/api/rest/columns/') and method == 'GET':
            data = next(column for column in self.columns if column['_id'] in path)
        elif path == f'/api/rest/articles/{ARTICLE_ID}' and method == 'GET':
            data = self.article
        elif path == '/upload/article' and method == 'POST':
            self.requests.append('upload')
            if len(request.post_data_buffer or b'') > 102400:
                return route.fulfill(status=422, json={'message': '文件大小不得超过 102400 bytes'})
            data = {
                'filename': 'small.png',
                'fileURL': 'http://127.0.0.1:3000/article/small.png',
                'fileURLS': [
                    'http://127.0.0.1:3000/article/small-1.png',
                    'http://127.0.0.1:3000/article/small-2.png'
                ]
            }
        elif path == f'/api/rest/articles/{ARTICLE_ID}' and method == 'PUT':
            self.requests.append('update')
            updates = request.post_data_json
            if len(updates['body'].encode()) > 102400:
                return route.fulfill(status=413, json={'message': 'request entity too large'})
            self.article.update({key: value for key, value in updates.items() if key in ('title', 'body', 'cover')})
            data = self.article
        elif path == '/api/rest/comments' and method == 'POST':
            payload = request.post_data_json
            self.requests.append(('comment', payload))
            comment = {
                '_id': '507f191e810c19729de860ee',
                'content': payload['content'],
                'date': '2026-12-02T00:00:00.000Z',
                'uid': {'_id': '507f191e810c19729de860ea', 'nikname': 'Author', 'avatar': ''}
            }
            self.article['comments'].append(comment)
            self.article['comment_num'] += 1
            data = {'_id': comment['_id'], 'content': comment['content'], 'aid': payload['aid']}
        elif path == '/article/small.png':
            return route.fulfill(status=200, content_type='image/png', body=PNG)
        else:
            return route.fulfill(status=404, json={'message': f'Unexpected API: {method} {path}'})
        route.fulfill(status=status, json={'message': 'ok', 'data': data})

    def assert_saved(self):
        expect(self.page.locator('.blog-article .blog-item--title')).to_have_text('Saved after retry', timeout=2500)
        self.assertEqual(self.errors, [])

    def test_cover_upload_can_retry_after_size_error(self):
        self.title.fill('Saved after retry')
        cover = self.page.locator('.blog-write--cover')
        cover.set_input_files({'name': 'large.png', 'mimeType': 'image/png', 'buffer': PNG + b'0' * 102401})
        self.save.click()
        expect(self.page.locator('.blog-message')).to_contain_text('文件大小不得超过')
        cover.set_input_files({'name': 'small.png', 'mimeType': 'image/png', 'buffer': PNG})
        self.save.click()
        self.assert_saved()
        self.assertEqual(self.requests, ['upload', 'upload', 'update'])

    def test_body_can_retry_after_request_size_error(self):
        self.title.fill('Saved after retry')
        self.body.fill('x' * 110000)
        self.save.click()
        expect(self.page.locator('.blog-message')).to_contain_text('request entity too large')
        self.body.fill('Smaller article body')
        self.save.click()
        self.assert_saved()
        self.assertEqual(self.requests, ['update', 'update'])

    def test_empty_title_can_be_corrected_and_saved(self):
        self.title.fill('')
        self.save.click()
        expect(self.page.locator('.blog-message')).to_contain_text('请先填写文章标题')
        self.title.fill('Saved after retry')
        self.save.click()
        self.assert_saved()

    def test_editor_inserts_all_uploaded_images(self):
        image_menu = self.page.locator('.w-e-toolbar [data-title="图片"]')
        with self.page.expect_file_chooser() as chooser:
            image_menu.click()
            self.page.locator('.w-e-up-btn').click()
        chooser.value.set_files([
            {'name': 'one.png', 'mimeType': 'image/png', 'buffer': PNG},
            {'name': 'two.png', 'mimeType': 'image/png', 'buffer': PNG}
        ])

        images = self.page.locator('.blog-write--wrap img')
        expect(images).to_have_count(2)
        expect(images.nth(0)).to_have_attribute('src', 'http://127.0.0.1:3000/article/small-1.png')
        expect(images.nth(1)).to_have_attribute('src', 'http://127.0.0.1:3000/article/small-2.png')
        self.assertEqual(self.requests, ['upload'])
        self.assertEqual(self.errors, [])

    def test_clear_can_be_used_twice_without_leaving_editor(self):
        self.clean.click()
        expect(self.body).to_have_text('')
        self.body.fill('Another paragraph')
        self.clean.click()
        expect(self.body).to_have_text('', timeout=2500)
        self.assertEqual(self.errors, [])

    def test_article_comments_render_and_submit_without_browser_uid(self):
        self.page.goto(f'{self.base_url}/#/article/{ARTICLE_ID}', wait_until='networkidle')
        expect(self.page.locator('.blog-comment--item')).to_have_count(1)
        expect(self.page.locator('.blog-comment--item')).to_contain_text('Existing comment')
        expect(self.page.locator('.blog-comment--user strong')).to_have_text('Reader123')
        avatar = self.page.locator('.blog-comment--avatar')
        expect(avatar).to_have_attribute('src', '/images/logo.jpg')
        self.page.wait_for_function(
            "document.querySelector('.blog-comment--avatar')?.naturalWidth > 0"
        )
        self.page.locator('.blog-comment--input').fill('A new comment')
        self.page.locator('[data-comment-submit]').click()

        expect(self.page.locator('.blog-comment--item')).to_have_count(2)
        expect(self.page.locator('.blog-comment--item').last).to_contain_text('A new comment')
        comment_request = next(payload for kind, payload in self.requests if kind == 'comment')
        self.assertEqual(comment_request['aid'], ARTICLE_ID)
        self.assertEqual(comment_request['content'], 'A new comment')
        self.assertNotIn('uid', comment_request)
        self.assertEqual(self.errors, [])

    def test_columns_can_be_created_then_used_to_filter_articles(self):
        self.page.goto(f'{self.base_url}/#/columns', wait_until='networkidle')
        expect(self.page.locator('.blog-column--item')).to_have_count(1)
        self.assertTrue(any('uid=507f191e810c19729de860ea' in query for query in self.column_queries))
        layout_style = self.page.locator('.blog-column--item').first.evaluate(
            "element => ({ position: element.style.position, left: element.style.left })"
        )
        self.assertEqual(layout_style['position'], 'absolute')
        self.assertTrue(layout_style['left'], 'Packery should position each category tile')
        self.page.locator('[name="columnName"]').fill('JavaScript')
        self.page.locator('[data-column-submit]').click()
        new_column = self.page.locator('.blog-column--item[data-id="507f191e810c19729de860ed"]')
        expect(new_column).to_contain_text('JavaScript')
        new_column.click()
        expect(self.page.locator('.blog-content--item')).to_have_count(0)
        self.assertIn(('column', {'name': 'JavaScript'}), self.requests)
        self.assertEqual(self.errors, [])

    def test_search_enter_icon_repeat_and_refresh(self):
        self.page.goto(f'{self.base_url}/#/index', wait_until='networkidle')
        search = self.page.locator('[data-input="articles"]')
        search.fill('Original')
        search.press('Enter')
        expect(self.page.locator('.blog-search--result')).to_contain_text('Original')
        expect(self.page.locator('.blog-content--item')).to_have_count(1)
        self.assertIn('q=Original', self.page.url)

        # Same URL and same keyword must make another request.
        with self.page.expect_response(lambda response: '/api/rest/articles?' in response.url):
            search.fill('Original')
            self.page.locator('[data-submit="articles"]').click()
        self.assertEqual(sum(query.get('q') == ['Original'] for query in self.article_queries), 2)
        self.page.reload(wait_until='networkidle')
        expect(self.page.locator('.blog-search--result')).to_contain_text('Original')
        expect(self.page.locator('.blog-content--item')).to_have_count(1)

        search.fill('nothing matches')
        self.page.locator('[data-submit="articles"]').click()
        expect(self.page.locator('.blog-content--item')).to_have_count(0)
        expect(self.page.locator('.blog-empty')).to_contain_text('没有找到')
        search.fill('')
        search.press('Enter')
        expect(self.page.locator('.blog-content--item')).to_have_count(1)
        self.assertEqual(self.errors, [])

    def test_search_category_empty_result_keeps_category_when_writing(self):
        column_id = self.columns[0]['_id']
        self.page.goto(f'{self.base_url}/#/column/{column_id}', wait_until='networkidle')
        search = self.page.locator('[data-input="articles"]')
        search.fill('C++ [入门]')
        search.press('Enter')
        expect(self.page.locator('.blog-empty')).to_contain_text('没有找到')
        self.assertEqual(self.article_queries[-1]['q'], ['C++ [入门]'])
        self.assertEqual(self.article_queries[-1]['column'], [column_id])
        self.page.locator('.blog-empty [data-router="write"]').click()
        expect(self.page.locator('.blog-write--column')).to_have_value(column_id)
        self.assertEqual(self.errors, [])


if __name__ == '__main__':
    unittest.main(verbosity=2)
