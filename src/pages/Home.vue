<template>
  <ComicGrid :comics="comics" summary="今天更新了" suffix="本漫画，持续更新中..." show-bookmark empty-text="暂无漫画数据" />
</template>

<script>
export default { name: 'HomePage' };
</script>

<script setup>
import { ref, onMounted } from 'vue';
import { showFailToast } from 'vant';
import ComicGrid from '../components/ComicGrid.vue';
import api from '../api';

const comics = ref([]);

/** 今日更新中已收藏的漫画优先，其余保持接口顺序。 */
onMounted(async () => {
  try {
    const rows = await api.daily();
    comics.value = rows.slice().sort((a, b) => Number(b.bookmark === '已收藏') - Number(a.bookmark === '已收藏'));
  } catch {
    showFailToast('获取更新失败');
  }
});
</script>
