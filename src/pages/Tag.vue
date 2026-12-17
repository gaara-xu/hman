<template>
  <ComicGrid :comics="comics" :summary="selectedTag ? '标签【' + selectedTag + '】下共' : ''"
    :empty-text="selectedTag ? '暂无该标签漫画' : ''">
    <template #before>
      <div class="tag-bar">
        <span v-for="tag in tags" :key="tag" class="tag-item" @click="selectTag(tag)">{{ tag }}</span>
      </div>
    </template>
  </ComicGrid>
</template>

<script>
export default { name: 'TagPage' };
</script>

<script setup>
import { ref, onMounted } from 'vue';
import { showFailToast } from 'vant';
import ComicGrid from '../components/ComicGrid.vue';
import api from '../api';

const tags = ref([]);
const selectedTag = ref('');
const comics = ref([]);

/** 获取可选分类。 */
onMounted(async () => {
  try {
    tags.value = await api.tags();
  } catch {
    showFailToast('获取标签失败');
  }
});

/** 仅显示当前选中的标签结果。 */
async function selectTag(tag) {
  selectedTag.value = tag;
  try {
    const rows = await api.byTag(tag);
    if (selectedTag.value === tag) comics.value = rows;
  } catch {
    showFailToast('标签漫画获取失败');
  }
}
</script>

<style scoped>
.tag-bar {
  padding: 12px 16px 0 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tag-item {
  background: #f8f8fa;
  border-radius: 12px;
  padding: 6px 16px;
  color: #ff5722;
  font-size: 15px;
  cursor: pointer;
  border: 1px solid #eee;
  transition: background .2s, color .2s;
}
.tag-item:hover {
  background: #ff5722;
  color: #fff;
}
</style>
