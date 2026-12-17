<template>
  <ComicGrid :comics="comics" summary="已收藏" :show-latest="false" empty-text="暂无收藏漫画">
    <template #actions="{ comic }">
      <van-button type="danger" size="small" @click="removeCollect(comic.id)">取消收藏</van-button>
    </template>
  </ComicGrid>
</template>

<script>
export default { name: 'CollectPage' };
</script>

<script setup>
import { ref, onMounted } from 'vue';
import { showFailToast, showSuccessToast } from 'vant';
import ComicGrid from '../components/ComicGrid.vue';
import api from '../api';

const comics = ref([]);

/** 获取当前收藏列表。 */
async function fetchCollect() {
  try {
    comics.value = await api.favorites();
  } catch {
    showFailToast('获取收藏失败');
  }
}

/** 取消收藏后重新读取收藏列表。 */
async function removeCollect(id) {
  try {
    await api.favorite(id, false);
    showSuccessToast('已取消收藏');
    await fetchCollect();
  } catch {
    showFailToast('取消收藏失败');
  }
}

onMounted(fetchCollect);
</script>
