<template>
  <view class="login">
    <view class="dna-card">
      <view class="dna-corner">01</view>

      <view class="dna-meta">
        <text class="dna-tag">FZTBCS</text>
        <text class="dna-dim">MOBILE / LOGIN</text>
      </view>

      <text class="title">登录</text>
      <text class="subtitle">进入 CS-Mobile · 编辑式技术极简</text>

      <view class="field-row">
        <text class="field-label">USERNAME</text>
        <input
          class="field"
          v-model="username"
          placeholder="用户名"
          placeholder-class="placeholder"
        />
      </view>

      <view class="field-row">
        <text class="field-label">PASSWORD</text>
        <input
          class="field"
          v-model="password"
          type="password"
          placeholder="密码"
          placeholder-class="placeholder"
          @confirm="onLogin"
        />
      </view>

      <button class="btn-pixel" :disabled="loading" @click="onLogin">
        {{ loading ? '登录中…' : '登录 →' }}
      </button>

      <text v-if="requires2fa" class="hint">该账号已开启二次验证（TOTP），2FA 流程将在后续版本接入</text>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { login } from '@/modules/auth/api'
import type { ApiError } from '@/shared/types/api'

const username = ref('')
const password = ref('')
const loading = ref(false)
const requires2fa = ref(false)

async function onLogin(): Promise<void> {
  if (!username.value || !password.value) {
    uni.showToast({ title: '请输入用户名和密码', icon: 'none' })
    return
  }
  loading.value = true
  requires2fa.value = false
  try {
    const pair = await login({ username: username.value, password: password.value })
    if (pair.requires2fa) {
      requires2fa.value = true
      return
    }
    uni.reLaunch({ url: '/modules/profile/pages/index/index' })
  } catch (err) {
    const e = err as ApiError
    uni.showToast({ title: e.message || '登录失败，请稍后重试', icon: 'none' })
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
/* 编辑式技术极简 + 像素融合层（对齐 FrontDoc-UID §15 / globals.css） */
@import '@/uni.scss';

.login {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: $cs-background;
  padding: 48rpx;
}

/* DNA 卡：白底 + 发丝线边框 + 硬阴影 + steps 跳变 */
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
}

.subtitle {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: $cs-muted-foreground;
}

.field-row {
  margin-top: 32rpx;
}

.field-label {
  display: block;
  margin-bottom: 8rpx;
  font-family: $cs-font-mono;
  font-size: 20rpx;
  color: $cs-muted-foreground;
}

.field {
  height: 88rpx;
  padding: 0 24rpx;
  border: 1rpx solid $cs-input;
  border-radius: 0;
  background: $cs-muted;
  font-size: 30rpx;
  color: $cs-foreground;
}

.placeholder {
  color: #b0a8b8;
}

/* 像素按钮：实色 + 硬阴影 + steps 跳变（对齐前端 .btn-pixel） */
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

.btn-pixel[disabled] {
  opacity: 0.6;
}

.hint {
  margin-top: 24rpx;
  font-size: 24rpx;
  color: $cs-destructive;
  text-align: center;
}
</style>
