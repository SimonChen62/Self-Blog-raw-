import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { merge } from 'webpack-merge'
import common from './webpack.common.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const projectRoot = path.resolve(__dirname, '..')

export default merge(common, {
  mode: 'development',
  devtool: 'inline-source-map',
  devServer: {
    static: {
      directory: path.resolve(projectRoot, 'public')
    },
    host: 'localhost',
    port: 8080,
    open: true,
    hot: true
  }
})
