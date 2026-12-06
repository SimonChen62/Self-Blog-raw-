/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-30 19:01:48
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-01 15:59:46
 * @FilePath: \d32\my-blog\config\webpack.prod.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { merge } from 'webpack-merge'
import common from './webpack.common.js'

export default merge(common, {
  mode: 'production',
  output: {
    filename: 'js/[name].[contenthash:8].js'
  },
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        // 所有第三方依赖库全部打包到 vendors 组中
        vendors: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all'
        }
      }
    }
  }
})
