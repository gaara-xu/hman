<template>
  <div class="mp3-detail-page">
    <h2>《{{ name }}》音频合集</h2>
    <div class="mp3-list-grid">
      <div v-for="ep in episodes" :key="ep" class="mp3-card" @click="playMp3(ep)">
        <div class="mp3-title mp3-title-link">{{ ep }}</div>
      </div>
    </div>
    <div v-if="!episodes.length" class="no-data">暂无数据</div>
    <audio v-if="audioUrl" :src="audioUrl" controls autoplay style="width:100%;margin-top:24px;" />
  </div>
</template>

<script setup>
/* global defineProps */
import { ref, watch } from 'vue';
import api from '../api';

const props = defineProps({ name: String, short: Boolean });
const episodes = ref([]);
const audioUrl = ref('');

/** 两类音频共用详情，切换合集时重置播放状态。 */
watch(() => [props.name, props.short], async ([name, short]) => {
  audioUrl.value = '';
  episodes.value = [];
  try {
    const rows = await api.audioEpisodes(name);
    if (name === props.name && short === props.short) episodes.value = rows;
  } catch {
    // 与原音频页一致，请求失败时保留空列表。
  }
}, { immediate: true });

/** 按路由指定的音频类别生成播放地址。 */
function playMp3(ep) {
  audioUrl.value = api.audioUrl(ep, props.short);
}
</script>

<style scoped>
.mp3-detail-page { background: #fff; min-height: 100vh; padding: 24px; }
.mp3-list-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 24px 16px;
  padding: 24px 0 0 0;
}
.mp3-card {
  background: #fafafa;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
  padding: 18px 8px 12px 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: box-shadow .2s;
}
.mp3-card:hover {
  box-shadow: 0 4px 16px rgba(0,0,0,0.10);
}
.mp3-title {
  font-size: 16px;
  font-weight: 500;
  color: #222;
  margin-bottom: 10px;
  text-align: center;
  word-break: break-all;
  cursor: pointer;
  transition: color .2s;
}
.mp3-title-link:hover {
  color: #ff5722;
}
.no-data { color: #888; text-align: center; margin: 32px 0; }
@media (max-width: 600px) {
  .mp3-list-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 16px 8px;
    padding: 16px 0 0 0;
  }
}
</style>
