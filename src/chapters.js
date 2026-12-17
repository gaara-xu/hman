/** 从章节编号或后端返回的跳转地址中提取有效编号，过滤首尾占位值 0。 */
export function routeId(value) {
  const match = String(value ?? '').trim().match(/(\d+)\/?(?:[?#].*)?$/);
  return match && Number(match[1]) > 0 ? match[1] : '';
}

/** 章节主键优先，旧数据没有主键时沿用原有 macpath 跳转逻辑。 */
export function chapterId(chapter) {
  return routeId(chapter?.id) || routeId(chapter?.macpath);
}
