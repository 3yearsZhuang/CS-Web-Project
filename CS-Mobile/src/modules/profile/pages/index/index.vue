<template>
  <view class="home">
    <!-- 加载中 -->
    <view v-if="loading" class="dna-card">
      <view class="dna-corner">02</view>
      <view class="dna-meta">
        <text class="dna-tag">FZTBCS</text>
        <text class="dna-dim">LOADING</text>
      </view>
      <text class="subtitle">加载中…</text>
    </view>

    <!-- 未登录态：引导登录 -->
    <view v-else-if="!user" class="dna-card">
      <view class="dna-corner">02</view>
      <view class="dna-meta">
        <text class="dna-tag">FZTBCS</text>
        <text class="dna-dim">GUEST</text>
      </view>
      <text class="title">你好，访客</text>
      <text class="subtitle">登录后体验完整功能</text>
      <button class="btn-pixel" @click="goLogin">去登录 →</button>
    </view>

    <!-- 已登录态：用户信息 DNA 卡 -->
    <view v-else class="dna-card">
      <view class="dna-corner">01</view>
      <view class="dna-meta">
        <text class="dna-tag">FZTBCS</text>
        <text class="dna-dim">PROFILE / {{ (user.roles || []).join(', ') || 'USER' }}</text>
      </view>

      <text class="title">{{ user.user.username }}</text>
      <text class="subtitle">{{ user.user.email }}</text>

      <view class="data-row">
        <text class="data-label">2FA</text>
        <text class="data-value">{{ user.twoFactorEnabled ? '已开启' : '未开启' }}</text>
      </view>
      <view class="data-row">
        <text class="data-label">SESSION</text>
        <text class="data-value">ACTIVE</text>
      </view>

      <button class="btn-pixel danger" @click="onLogout">退出登录</button>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { fetchMe, logout } from '@/modules/auth/api'
import { hasTokens } from '@/shared/utils/storage'
import type { CurrentUser } from '@/shared/types/api'

const loading = ref(true)
const user = ref<CurrentUser | null>(null)

onMounted(async () => {
  if (!hasTokens()) {
    uni.reLaunch({ url: '/modules/auth/pages/login/index' })
    return
  }
  try {
    user.value = await fetchMe()
  } catch {
    uni.reLaunch({ url: '/modules/auth/pages/login/index' })
  } finally {
    loading.value = false
  }
})

function goLogin(): void {
  uni.reLaunch({ url: '/modules/auth/pages/login/index' })
}

async function onLogout(): Promise<void> {
  await logout()
  uni.reLaunch({ url: '/modules/auth/pages/login/index' })
}
</script>

<style scoped lang="scss">
/* 编辑式技术极简 + 像素融合层（对齐 FrontDoc-UID §15 / globals.css） */
@import '@/uni.scss';

.home {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $cs-background;
  padding: 48rpx;
}

/* DNA 卡：白底 + 硬边框 + 硬阴影 + steps 跳变 */
.dna-card {
  position: relative;
  width: 100%;
  max-width: 480px;
  padding: 56rpx 40rpx 48rpx;
  background: $cs-card;
  border: $cs-pixel-border;
  box-shadow: $cs-pixel-shadow;
  display: flex;
  flex-direction: column;
}

/* 右上像素角标 */
.dna-corner {
  position: absolute;
  top: -1rpx;
  right: -1rpx;
  padding: 8rpx 16rpx;
  background: $cs-primary;
  color: $cs-primary-foreground;
  font-family: $cs-font-mono;
  font-size: 24rpx;
  line-height: 1.2;
}

/* meta 行：等宽元数据 */
.dna-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 20rpx;
  border-bottom: $cs-hairline;
  font-family: $cs-font-mono;
  font-size: 20rpx;
}

.dna-tag {
  color: $cs-primary;
  font-weight: 600;
}

.dna-dim {
  color: $cs-muted-foreground;
}

.title {
  margin-top: 40rpx;
  font-family: $cs-font-serif;
  font-size: 56rpx;
  font-weight: 600;
  color: $cs-foreground;
  word-break: break-all;
}

.subtitle {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $cs-muted-foreground;
}

.data-row {
  display: flex;
  justify-content: space-between;
  margin-top: 24rpx;
  padding: 16rpx 0;
  border-bottom: $cs-hairline;
}

.data-label {
  font-family: $cs-font-mono;
  font-size: 20rpx;
  color: $cs-muted-foreground;
}

.data-value {
  font-size: 28rpx;
  color: $cs-foreground;
}

/* 像素按钮：实色 + 硬阴影 + steps 跳变 */
.btn-pixel {
  margin-top: 48rpx;
  height: 88rpx;
  line-height: 88rpx;
  background: $cs-primary;
  color: $cs-primary-foreground;
  border: $cs-pixel-border;
  border-radius: 0;
  box-shadow: $cs-pixel-shadow;
  font-size: 30rpx;
  font-weight: 600;
  transition: transform 0.08s $cs-pixel-steps, box-shadow 0.08s $cs-pixel-steps;
}

.btn-pixel:active {
  transform: translate(2rpx, 2rpx);
  box-shadow: 2rpx 2rpx 0 rgba(30, 18, 51, 0.9);
}

/* 破坏性操作：destructive 红底 + 硬阴影（对齐前端 .btn-pixel-danger） */
.btn-pixel.danger {
  background: $cs-destructive;
  box-shadow: 3px 3px 0 rgba(30, 18, 51, 0.9);
}
</style>
