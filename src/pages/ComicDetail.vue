<template>
  <div class="comic-detail" v-if="detail">
    <div class="detail-header">
      <img class="detail-cover" :src="detail.var2 ? detail.var2 : detail.hmanlogo" :alt="detail.hmanname" />
      <div class="detail-info">
        <h2 class="detail-title">{{ detail.hmanname }}</h2>
        <div class="detail-row">
          <span class="detail-label">类型：</span>{{ detail.hmantag }}
        </div>
        <div class="detail-row">
          <span class="detail-label">更新至：</span><span class="update-ep">{{ detail.hmanupdate }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">漫画连载状态：</span>
          <span :class="isFinished ? 'status-finished' : 'status-serial'">
            {{ isFinished ? '已完结' : '连载中...' }}
          </span>
        </div>
        <div class="detail-desc">{{ detail.hmanremake }}</div>
        <div class="detail-btns">
          <van-button type="primary" icon="book-o" size="small" :disabled="!resumeChapter" @click="goRead(resumeChapter)">开始阅读</van-button>
          <van-button
            v-if="!detail.bookmark"
            type="default"
            icon="star-o"
            size="small"
            @click="addCollect"
          >收藏</van-button>
          <van-button
            v-else
            type="danger"
            icon="star"
            size="small"
            @click="removeCollect"
          >取消收藏</van-button>
          <van-button
            v-if="!isFinished"
            type="warning"
            icon="flag-o"
            size="small"
            @click="setFinished"
          >设为完结</van-button>
        </div>
      </div>
    </div>
    <div class="chapter-list">
      <div class="chapter-grid">
        <van-button
          v-for="chapter in chapters"
          :key="chapter.id"
          :type="isCurrentRead(chapter.id) ? 'success' : 'default'"
          size="small"
          :class="['chapter-btn', { 'current-read': isCurrentRead(chapter.id) }]"
          @click="goRead(chapter)"
        >
          {{ chapter.strb || chapter.levelname }}
        </van-button>
      </div>
    </div>
  </div>
  <div v-else class="no-data">暂无数据</div>
</template>

<script>
import api from '../api';
import { chapterId } from '../chapters';

export default {
  name: 'ComicDetail',
  /** 初始化漫画详情。 */
  data() {
    return {
      detail: null,
      chapters: [],
      isFinished: false
    }
  },
  computed: {
    /** 续读记录只在当前目录内匹配，记录失效时从首个可读章节开始。 */
    resumeChapter() {
      return this.chapters.find(chapter => this.isCurrentRead(chapter.id) && chapterId(chapter))
        || this.chapters.find(chapter => chapterId(chapter));
    },
    /** 统一阅读记录编号格式。 */
    currentReadId() {
      return this.detail && this.detail.readhistory ? String(this.detail.readhistory).trim() : '';
    }
  },
  /** 进入详情时加载目录。 */
  created() {
    this.fetchDetail();
  },
  methods: {
    /** 收藏当前漫画并刷新详情。 */
    async addCollect() {
      if (!this.detail || !this.detail.id) return;
      try {
        await api.favorite(this.detail.id, true);
        this.$toast && this.$toast.success('已收藏');
        this.fetchDetail();
      } catch (e) {
        this.$toast && this.$toast.fail('收藏失败');
      }
    },
    /** 取消收藏并刷新详情。 */
    async removeCollect() {
      if (!this.detail || !this.detail.id) return;
      try {
        await api.favorite(this.detail.id, false);
        this.$toast && this.$toast.success('已取消收藏');
        this.fetchDetail();
      } catch (e) {
        this.$toast && this.$toast.fail('取消收藏失败');
      }
    },
    /** 判断章节是否为上次阅读位置。 */
    isCurrentRead(chapterId) {
      return String(chapterId) === this.currentReadId;
    },
    /** 开始阅读和目录按钮共用章节跳转逻辑。 */
    goRead(chapter) {
      const id = chapterId(chapter);
      if (id) this.$router.push({ name: 'ComicReader', params: { id } });
    },
    /** 清理章节名称中的转义文本。 */
    cleanText(str) {
      if (!str) return '';
      return str.replace(/&[a-zA-Z]+;/g, '').replace(/…+/g, '');
    },
    /** 读取漫画详情并按集数整理目录。 */
    async fetchDetail() {
      const id = this.$route.params.id;
      try {
        const data = await api.detail(id);
        if (data && data.hmanDetail) {
          data.hmanDetail.hmanupdate = this.cleanText(data.hmanDetail.hmanupdate);
          // 判断完结状态
          this.isFinished = !!data.hmanDetail.hmanover;
        }
        this.detail = data.hmanDetail;
        // 按 level 升序排序
        this.chapters = (data.list || [])
          .map(chap => ({
            ...chap,
            strb: this.cleanText(chap.strb),
            levelname: this.cleanText(chap.levelname)
          }))
          .sort((a, b) => (a.level || 0) - (b.level || 0));
      } catch (e) {
        this.$toast && this.$toast.fail('加载失败');
      }
    },
    /** 标记当前漫画为已完结。 */
    async setFinished() {
      if (!this.detail || !this.detail.id) return;
      try {
        await api.finish(this.detail.id);
        this.isFinished = true;
        this.$toast && this.$toast.success('已设为完结');
      } catch (e) {
        this.$toast && this.$toast.fail('操作失败');
      }
    }
  }
}
</script>

<style scoped>
.comic-detail {
  background: #fff;
  min-height: 100vh;
  padding: 24px 16px 0 16px;
}
.detail-header {
  display: flex;
  align-items: flex-start;
  gap: 32px;
  margin-bottom: 32px;
  flex-wrap: wrap;
}
.detail-cover {
  width: 180px;
  height: 260px;
  object-fit: cover;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
  background: #eee;
}
.detail-info {
  flex: 1;
  min-width: 220px;
}
.detail-title {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 12px;
}
.detail-row {
  margin-bottom: 8px;
  font-size: 15px;
  color: #444;
  text-align: left;
  display: flex;
  align-items: center;
}
.detail-label {
  color: #ff5722;
  font-weight: 500;
  margin-right: 8px;
}
.status-finished {
  color: #d32f2f;
  font-weight: bold;
}
.status-serial {
  color: #2196f3;
  font-weight: bold;
}
.detail-desc {
  color: #444;
  margin-bottom: 16px;
  font-size: 15px;
  line-height: 1.7;
  text-align: left;
}
.detail-btns {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}
.chapter-list {
  margin-top: 24px;
}
.chapter-title {
  color: #ff5722;
  font-size: 16px;
}
.chapter-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 8px;
  margin-top: 12px;
  align-items: flex-start;
}
.chapter-btn {
  margin-bottom: 4px;
  min-width: 110px;
  max-width: 100%;
  white-space: pre-line;
  word-break: break-all;
  text-align: left;
  font-size: 15px;
  padding: 8px 14px;
  background: #f7f7f7;
  border-radius: 6px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.03);
  transition: box-shadow .2s;
}
.chapter-btn:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.10);
}
.current-read {
  background: #e0f7fa !important;
  color: #009688 !important;
  border: 1.5px solid #009688 !important;
}
.no-data {
  text-align: center;
  color: #888;
  padding: 32px 0;
}
@media (max-width: 800px) {
  .detail-header {
    flex-direction: column;
    gap: 16px;
    align-items: center;
  }
  .detail-cover {
    width: 120px;
    height: 170px;
  }
  .detail-title {
    font-size: 20px;
  }
}
</style>
