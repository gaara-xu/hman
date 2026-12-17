import axios from 'axios';

const host = 'http://192.168.3.110';
const client = axios.create({ baseURL: host + ':8080' });

/** 统一处理漫画接口路径和响应正文，路径参数由调用方按需编码。 */
async function get(path, options) {
  const { data } = await client.get('/vuehman/' + path, options);
  return data;
}

/** 兼容直接返回数组和包含 list 的分页对象。 */
async function list(path) {
  const data = await get(path);
  return Array.isArray(data) ? data : data?.list || [];
}

export default {
  /** 获取今日更新。 */
  daily() { return list('getDailyUpdate'); },
  /** 换一批随机推荐。 */
  random() { return list('randomHman/40'); },
  /** 获取全部标签。 */
  tags() { return list('getHmanTag'); },
  /** 根据标签查询漫画。 */
  byTag(tag) { return list('searchAllByTag/' + encodeURIComponent(tag)); },
  /** 按名称查询漫画。 */
  search(keyword) { return list('searchAllByHmanname/' + encodeURIComponent(keyword)); },
  /** 获取收藏清单。 */
  favorites() { return list('getHmanCollect'); },
  /** 切换指定漫画的收藏状态。 */
  favorite(id, enabled) { return get((enabled ? 'addHmanCollect/' : 'removeHmanCollect/') + id); },
  /** 获取漫画资料、阅读记录与目录。 */
  detail(id) { return get('getHmanDetail/' + id); },
  /** 将漫画标记为完结。 */
  finish(id) { return get('updateHmanoverById/' + id); },
  /** 读取指定章节，服务端同时记录阅读进度。 */
  chapter(id, signal) { return get('getHmanPage/' + id, { signal }); },
  /** 提交缺图章节的更新任务。 */
  download(id) { return get('download/' + id); },
  /** 获取后台设置的手机漫画宽度。 */
  async mobileWidth() {
    const { data } = await client.get('/ai/configs');
    const value = Number(data.items?.find(row => row.kname === '手机漫画显示宽度')?.kvalue);
    return Number.isInteger(value) && value >= 1 && value <= 100 ? value : 60;
  },
  /** 获取长篇或短篇音频列表。 */
  audioList(short) { return list(short ? 'getMp3List' : 'getMp3sList'); },
  /** 获取音频合集。 */
  audioEpisodes(name) { return list('getMp3Info/' + encodeURIComponent(name)); },
  /** 保留两类音频原有的静态服务目录。 */
  audioUrl(file, short) {
    return host + ':8888/' + (short ? 'mp3p/' : 'mp3/') + file.replace(/\.mp3$/, '') + '.mp3';
  }
};
