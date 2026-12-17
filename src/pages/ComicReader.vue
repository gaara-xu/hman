<template>
  <div class="comic-reader" :style="{ '--mobile-comic-width': mobileWidth + 'vw' }">
    <div v-if="failed" class="reader-message">
      加载失败
      <van-button size="small" @click="loadChapter(route.params.id)">重试</van-button>
    </div>
    <div v-else-if="!page" class="reader-message">加载中…</div>
    <template v-else>
      <div :key="page.hman.id" class="chapter-scroll" tabindex="0"
        @touchstart.passive="beginSwipe" @touchmove.passive="trackSwipe"
        @touchcancel="cancelSwipe" @touchend.passive="finishSwipe" @wheel.passive="onWheel">
        <div v-if="page.images.length" class="comic-reader-images">
          <img v-for="img in page.images" :key="img.url" :src="img.url" class="comic-img" alt="" />
          <div class="chapter-end">
            {{ loading ? '加载中…' : nextId ? '继续上滑，阅读下一话' : '已是最后一话' }}
          </div>
        </div>
        <div v-else class="reader-message">
          <span v-if="requested">已请求更新</span>
          <button v-else class="update-btn" :disabled="updating" @click="updateImages">点击更新</button>
        </div>
      </div>
      <div class="comic-reader-nav custom-nav">
        <span class="nav-btn" @click="goPage('up')">上一页</span>
        <span class="nav-btn" @click="router.push(page.homeUrl || '/')">首页</span>
        <span class="nav-btn" @click="goCatalog">目录</span>
        <span class="nav-btn" @click="goPage('next')">下一页</span>
      </div>
    </template>
    <div v-if="tip" class="page-tip" role="status">{{ tip }}</div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api';
import { routeId } from '../chapters';

const router = useRouter();
const route = useRoute();
const page = ref(null);
const mobileWidth = ref(60);
const loading = ref(false);
const failed = ref(false);
const requested = ref(false);
const updating = ref(false);
const tip = ref('');
const nextId = computed(() => {
  const id = routeId(page.value?.nextUrl);
  return id === String(page.value?.hman.id) ? '' : id;
});
let pending;
let tipTimer;
let swipe = null;
let lastWheel = 0;
let navigating = false;

/** 短暂显示翻页边界或下载失败提示。 */
function notify(message) {
  clearTimeout(tipTimer);
  tip.value = message;
  tipTimer = setTimeout(() => { tip.value = ''; }, 1800);
}

/** 只加载当前路由对应的章节，新内容就绪后替换独立滚动区，避免继承上一话惯性。 */
async function loadChapter(id) {
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  cancelSwipe();
  loading.value = true;
  failed.value = false;
  requested.value = false;
  updating.value = false;
  tip.value = '';
  try {
    const data = await api.chapter(id, controller.signal);
    if (controller.signal.aborted) return;
    if (!data?.hman?.id) throw new Error('章节不存在');
    page.value = { ...data, images: data.images || [] };
    const hman = data.hman;
    const comic = hman.hmanname || hman.name || hman.title || '';
    const chapter = hman.strb || hman.levelname || hman.chaptername;
    document.title = chapter ? comic + ' - ' + chapter : comic;
  } catch {
    if (!controller.signal.aborted) {
      page.value = null;
      failed.value = true;
    }
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}

/** 缺图章节沿用手动更新，旧章节的响应不能影响后续章节。 */
async function updateImages() {
  if (updating.value || loading.value) return;
  const current = page.value;
  updating.value = true;
  try {
    await api.download(current.hman.id);
    if (page.value === current) requested.value = true;
  } catch {
    if (page.value === current) notify('更新失败');
  } finally {
    if (page.value === current) updating.value = false;
  }
}

/** 按钮和手势共用路由入口，一次只切换一话。 */
async function goPage(direction) {
  if (loading.value || navigating || !page.value) return;
  const id = direction === 'up' ? routeId(page.value.upUrl) : nextId.value;
  if (!id || id === String(page.value.hman.id)) {
    notify(direction === 'up' ? '已是第一话' : '已是最后一话');
    return;
  }
  navigating = true;
  try {
    await router.push({ name: 'ComicReader', params: { id } });
  } finally {
    navigating = false;
  }
}

/** 按当前漫画的详情编号返回目录。 */
function goCatalog() {
  const id = routeId(page.value.detailsUrl);
  if (id) router.push({ name: 'ComicDetail', params: { id } });
}

/** 图片尚未加载完时高度会变，避免把临时的短页面当作章末。 */
function canContinue(el) {
  if (loading.value || !nextId.value || !page.value.images.length) return false;
  if (el.scrollHeight - el.clientHeight - el.scrollTop > 3) return false;
  return Array.from(el.querySelectorAll('img')).every(img => img.complete);
}

/** 仅保存到达章末时的坐标，兼容一次滑动到底后继续上划。 */
function trackSwipe(event) {
  if (event.touches.length !== 1) {
    swipe = null;
    return;
  }
  if (swipe === null || swipe?.start) return;
  if (canContinue(event.currentTarget)) {
    const { clientX, clientY, identifier } = event.touches[0];
    swipe.start = { clientX, clientY, identifier };
  }
}

/** 新的单指手势才允许翻页，多指缩放中途松开一指也不触发。 */
function beginSwipe(event) {
  swipe = event.touches.length === 1 ? {} : null;
  trackSwipe(event);
}

/** 清除当前滑动的起点。 */
function cancelSwipe() {
  swipe = null;
}

/** 在底部继续向上划过 48 像素才翻页，松手后再切换，避免惯性带入新章节。 */
function finishSwipe(event) {
  const start = swipe?.start;
  cancelSwipe();
  const end = event.changedTouches[0];
  if (!start || !end || start.identifier !== end.identifier || event.touches.length) return;
  const dy = start.clientY - end.clientY;
  if (dy >= 48 && dy > Math.abs(start.clientX - end.clientX) && canContinue(event.currentTarget)) {
    goPage('next');
  }
}

/** 桌面端支持在章末继续向下滚轮，忽略触控板惯性和缩放。 */
function onWheel(event) {
  const now = Date.now();
  const fresh = now - lastWheel > 220;
  lastWheel = now;
  if (fresh && !event.ctrlKey && event.deltaY > Math.abs(event.deltaX) && canContinue(event.currentTarget)) {
    goPage('next');
  }
}

api.mobileWidth().then(width => { mobileWidth.value = width; }).catch(() => { /* 保留默认宽度 */ });
watch(() => route.params.id, id => {
  if (route.name === 'ComicReader') loadChapter(id);
}, { immediate: true });

/** 离开阅读器时停止等待旧请求并清理提示。 */
onBeforeUnmount(() => {
  pending?.abort();
  clearTimeout(tipTimer);
});
</script>

<style scoped>
.comic-reader {
  position: fixed;
  inset: 0;
  background: #fff;
}
.chapter-scroll {
  height: 100%;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  overflow-anchor: none;
  scroll-behavior: auto;
}
.reader-message {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  gap: 12px;
  color: #888;
}
.chapter-end {
  color: #888;
  font-size: 13px;
  padding: 18px 0 calc(120px + env(safe-area-inset-bottom, 0px));
}
.comic-reader-images {
  width: 100vw;
  max-width: 900px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.comic-img {
  width: 100%;
  max-width: 900px;
  margin-bottom: 0;
  background: #eee;
  border-radius: 4px;
}
.custom-nav {
  font-size: 26px;
  color: #222;
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 100;
  width: 100vw;
  max-width: 900px;
  margin: 0 auto 0 auto;
  background: rgba(255,255,255,0.92);
  border-radius: 18px 18px 0 0;
  box-shadow: 0 -2px 16px rgba(0,0,0,0.10);
  padding: 32px 0 32px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.nav-btn {
  cursor: pointer;
  padding: 0 40px;
  font-size: 1em;
  transition: color .2s, background .2s;
  border-radius: 10px;
  user-select: none;
}
.nav-btn:hover {
  color: #ff5722;
  background: rgba(255,87,34,0.08);
}
@media (max-width: 800px) {
  .chapter-end {
    padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px));
  }
  .comic-reader-images {
    width: calc(100% - 16px);
  }
  .comic-img {
    display: block;
    height: auto;
  }
  .comic-reader-nav,
  .custom-nav {
    font-size: 16px;
    padding: 0 0 env(safe-area-inset-bottom, 0px);
    border-radius: 12px 12px 0 0;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
  }
  .nav-btn {
    line-height: 44px;
    padding: 0 10px;
    font-size: 0.98em;
    min-width: 0;
    flex: 1 1 0;
    text-align: center;
  }
}
@media (max-width: 600px) {
  .comic-reader-images {
    width: var(--mobile-comic-width, 60vw);
  }
  .nav-btn {
    padding: 0;
    font-size: clamp(12px, 3.4vw, 15px);
    white-space: nowrap;
  }
}
.update-btn {
  background: #ff5722;
  color: #fff;
  font-size: 22px;
  border: none;
  border-radius: 8px;
  padding: 16px 40px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.10);
  cursor: pointer;
  font-weight: bold;
  transition: background .2s;
}
.update-btn:hover {
  background: #d32f2f;
}
.page-tip {
  position: fixed;
  left: 50%;
  bottom: 80px;
  transform: translateX(-50%);
  background: linear-gradient(90deg, #ffb199 0%, #ff0844 100%);
  color: #fff;
  font-size: 18px;
  padding: 12px 32px;
  border-radius: 24px;
  box-shadow: 0 2px 12px rgba(0,0,0,0.10);
  z-index: 999;
  opacity: 0.92;
  pointer-events: none;
  animation: fadeInOut 2s;
}
@keyframes fadeInOut {
  0% { opacity: 0; }
  10% { opacity: 0.92; }
  90% { opacity: 0.92; }
  100% { opacity: 0; }
}
</style>
