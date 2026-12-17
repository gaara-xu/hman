<template>
  <ComicGrid :comics="comics" summary="随机推荐" compact show-bookmark :empty-text="loading ? '' : '暂无漫画数据'">
    <template #tools>
      <van-button type="primary" size="small" plain :loading="loading" @click="fetchRandom">换一批</van-button>
    </template>
  </ComicGrid>
</template>

<script>
export default { name: 'RandomPage' };
</script>

<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { showFailToast } from 'vant';
import ComicGrid from '../components/ComicGrid.vue';
import api from '../api';

const route = useRoute();
const comics = ref([]);
const loading = ref(false);

/** 首次进入和再次点击随机入口时刷新推荐，避免并发换批。 */
async function fetchRandom() {
  if (loading.value) return;
  loading.value = true;
  try {
    comics.value = await api.random();
  } catch {
    showFailToast('获取随机漫画失败');
  } finally {
    loading.value = false;
  }
}

watch(() => route.query.t, fetchRandom, { immediate: true });
</script>
