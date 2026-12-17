<template>
  <div class="comic-list" :class="{ compact }">
    <slot name="before" />
    <div v-if="summary" class="update-info">
      <span>{{ summary }} <strong>{{ comics.length }}</strong> {{ suffix }}</span>
      <slot name="tools" />
    </div>
    <div class="comic-list-grid">
      <article v-for="comic in comics" :key="comic.id" class="comic-card">
        <router-link class="detail" :to="{ name: 'ComicDetail', params: { id: comic.id } }">
          <div class="img-wrap">
            <img class="comic-img" :src="comic.var2 || comic.hmanlogo" :alt="comic.hmanname" />
            <span v-if="showBookmark && comic.bookmark === '已收藏'" class="corner" title="已收藏">★</span>
          </div>
          <div class="comic-title">{{ comic.hmanname }}</div>
        </router-link>
        <div class="comic-update">
          <span v-if="comic.hmanover" class="status-finished">已完结</span>
          <template v-else>更新：<span>{{ comic.hmanupdate || '—' }}</span></template>
        </div>
        <van-button v-if="showLatest && comic.hmanupdate && routeId(comic.macpath)"
          type="primary" size="small" :to="{ name: 'ComicReader', params: { id: routeId(comic.macpath) } }">
          {{ comic.hmanupdate }}
        </van-button>
        <slot name="actions" :comic="comic" />
      </article>
    </div>
    <div v-if="!comics.length && emptyText" class="no-data">{{ emptyText }}</div>
  </div>
</template>

<script setup>
/* global defineProps */
import { routeId } from '../chapters';

defineProps({
  comics: { type: Array, required: true },
  summary: String,
  suffix: { type: String, default: '本漫画' },
  emptyText: String,
  showLatest: { type: Boolean, default: true },
  showBookmark: Boolean,
  compact: Boolean
});
</script>

<style scoped>
.comic-list { background: #fff; min-height: 100vh; }
.update-info { padding: 12px 16px 0; font-size: 16px; color: #d32f2f; }
.update-info strong, .comic-update span { color: #ff5722; }
.comic-list-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: 24px 16px;
  padding: 24px 16px 0;
}
.comic-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 12px 8px 8px;
  border-radius: 8px;
  background: #fafafa;
  box-shadow: 0 2px 8px rgba(0,0,0,.04);
  transition: box-shadow .2s;
}
.comic-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.10); }
.detail { width: 100%; color: #222; text-decoration: none; }
.img-wrap { position: relative; width: 100px; height: 140px; margin: 0 auto 8px; }
.comic-img { width: 100%; height: 100%; object-fit: cover; border-radius: 6px; background: #eee; }
.corner {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg,#ffe082,#ffb300);
  clip-path: polygon(100% 0,0 100%,100% 100%);
  color: #fff;
  text-indent: 15px;
  line-height: 52px;
}
.comic-title { font-size: 16px; font-weight: 500; margin-bottom: 4px; word-break: break-all; }
.comic-update { font-size: 14px; color: #888; }
.comic-update .status-finished { color: #d32f2f; font-weight: bold; }
.no-data { color: #888; padding: 32px 0; }
.compact .update-info { display: flex; align-items: center; justify-content: space-between; font-size: 14px; color: #555; }
.compact .comic-list-grid { grid-template-columns: repeat(auto-fill,minmax(150px,1fr)); gap: 14px; padding: 14px 16px 28px; }
.compact .comic-card { background: #fff; padding: 0 0 10px; overflow: hidden; border: 1px solid #f0f0f0; }
.compact .img-wrap { width: 100%; height: auto; aspect-ratio: 3 / 4; }
.compact .comic-title { margin: 8px 8px 4px; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.compact .comic-update { margin: 0 8px 8px; font-size: 12px; }
.compact .status-finished { color: #2e7d32; }
@media (max-width: 600px) {
  .comic-list-grid { grid-template-columns: repeat(2, minmax(0,1fr)); gap: 16px 8px; padding: 16px 8px 0; }
  .img-wrap { width: 90px; height: 120px; }
  .compact .comic-list-grid { grid-template-columns: repeat(3,minmax(0,1fr)); gap: 8px; padding: 14px 8px 24px; }
}
</style>
