/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-30 19:01:48
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-01 16:27:14
 * @FilePath: \d32\my-blog\config\webpack.common.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import HtmlWebpackPlugin from 'html-webpack-plugin'
import webpack from 'webpack'
import { BundleAnalyzerPlugin } from 'webpack-bundle-analyzer'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const projectRoot = path.resolve(__dirname, '..')

export default {
  context: projectRoot,

  entry: {
    main: './modules/main.js'
  },

  module: {
    rules: [
      {
        test: /\.styl$/i,
        use: ['style-loader', 'css-loader', 'stylus-loader']
      },
      {
        test: /\.hbs$/i,
        loader: 'handlebars-loader'
      },
      {
        test: /\.(png|jpe?g|gif|svg)$/i,
        type: 'asset/resource',
        generator: {
          filename: 'images/[name][ext]'
        }
      }
    ]
  },

  output: {
    filename: 'js/[name].js',
    path: path.resolve(projectRoot, 'dist'),
    publicPath: '/',
    clean: true,
    assetModuleFilename: 'assets/[name][ext]'
  },

  plugins: [
    new HtmlWebpackPlugin({
      template: './views/index.html'
    }),
    new webpack.ProvidePlugin({
      jQuery: 'jquery',
      $: 'jquery'
    }),
    // new BundleAnalyzerPlugin({
    //   analyzerPort: 8889
    // })
  ]
}
