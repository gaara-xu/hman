<template>
  <ComicGrid :comics="comics" summary="搜索到" suffix="本相关漫画" empty-text="暂无搜索结果">
    <template #actions="{ comic }">
      <van-button :type="comic.collected ? 'danger' : 'warning'" size="small" @click="toggleCollect(comic)">
        {{ comic.collected ? '取消收藏' : '收藏' }}
      </van-button>
    </template>
  </ComicGrid>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { showFailToast, showSuccessToast } from 'vant';
import ComicGrid from '../components/ComicGrid.vue';
import api from '../api';

const comics = ref([]);
const route = useRoute();

/** 只采用当前关键词的搜索结果，并关联收藏状态。 */
async function search(keyword) {
  if (!keyword?.trim()) {
    comics.value = [];
    return;
  }
  try {
    const [rows, favorites] = await Promise.all([api.search(keyword), api.favorites()]);
    if (keyword !== route.query.keyword) return;
    const ids = new Set(favorites.map(row => row.id));
    comics.value = rows.map(row => ({ ...row, collected: ids.has(row.id) }));
  } catch {
    showFailToast('搜索失败');
  }
}

/** 变更收藏后同步搜索结果。 */
async function toggleCollect(comic) {
  const enabled = !comic.collected;
  try {
    await api.favorite(comic.id, enabled);
    showSuccessToast(enabled ? '已收藏' : '已取消收藏');
    await search(route.query.keyword);
  } catch {
    showFailToast(enabled ? '收藏失败' : '取消收藏失败');
  }
}

watch(() => route.query.keyword, search, { immediate: true });
</script>
