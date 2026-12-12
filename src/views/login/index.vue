<template>
	<div class="login-container">
		<!-- 左侧：品牌与产品说明（安静的中性表面，唯一亮点是一颗在线状态点） -->
		<aside class="login-aside">
			<div class="login-aside-top">
				<img class="login-mark" src="/favicon.ico" alt="Ops-Go 标志" />
				<span class="login-wordmark">Ops-Go</span>
			</div>
			<div class="login-aside-body">
				<h2 class="login-aside-title">运维工作台</h2>
				<p class="login-aside-desc">管理主机、SSH 会话、脚本任务与告警，一切状态清晰可见。</p>
				<div class="login-aside-status">
					<span class="og-status-dot" aria-hidden="true"></span>
					<span>系统运行正常</span>
				</div>
			</div>
			<div class="login-aside-foot">一站式运维解决方案</div>
		</aside>

		<!-- 右侧：登录卡片 -->
		<main class="login-main">
			<div class="login-card">
				<header class="login-card-header">
					<h1 class="login-card-title">登录 Ops-Go</h1>
					<p class="login-card-subtitle">{{ getThemeConfig.globalViceTitleMsg }}</p>
				</header>
				<section class="login-card-content">
					<Account />
				</section>
				<footer class="login-card-footer">
					<p class="login-card-footer-tip">忘记密码请联系系统管理员</p>
				</footer>
			</div>
		</main>
	</div>
</template>

<script setup lang="ts" name="loginIndex">
import { defineAsyncComponent, onMounted, computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useThemeConfig } from '/@/stores/themeConfig';
import { NextLoading } from '/@/utils/loading';

// 引入组件
const Account = defineAsyncComponent(() => import('/@/views/login/component/account.vue'));

// 定义变量内容
const storesThemeConfig = useThemeConfig();
const { themeConfig } = storeToRefs(storesThemeConfig);

// 获取布局配置信息
const getThemeConfig = computed(() => {
	return themeConfig.value;
});

// 页面加载时
onMounted(() => {
	NextLoading.done();
});
</script>

<style scoped lang="scss">
/* 非对称分栏：左侧品牌冷静，右侧表单清晰。全屏、桌面比例。 */
.login-container {
	display: flex;
	width: 100%;
	height: 100%;
	background: var(--og-ink-050);
}

/* --- 左侧品牌区 ---------------------------------------------------------- */
.login-aside {
	position: relative;
	display: flex;
	flex-direction: column;
	flex: 0 0 46%;
	padding: var(--og-space-8) var(--og-space-10);
	background: var(--og-ink-900);
	color: var(--og-text-primary-dark);
	overflow: hidden;
}

.login-aside-top {
	display: flex;
	align-items: center;
	gap: var(--og-space-3);
}

.login-mark {
	width: 32px;
	height: 32px;
	flex: none;
}

.login-wordmark {
	font-size: 18px;
	font-weight: 600;
	letter-spacing: -0.01em;
}

.login-aside-body {
	margin: auto 0;
	max-width: 24rem;
}

.login-aside-title {
	margin: 0 0 var(--og-space-4);
	font-size: 28px;
	line-height: 1.2;
	font-weight: 600;
	letter-spacing: -0.01em;
}

.login-aside-desc {
	margin: 0;
	font-size: 14px;
	line-height: 1.7;
	color: var(--og-text-secondary-dark);
}

.login-aside-status {
	display: flex;
	align-items: center;
	gap: var(--og-space-2);
	margin-top: var(--og-space-8);
	font-size: 13px;
	color: var(--og-text-secondary-dark);
}

/* 签名细节：安静的绿色在线点，不闪烁、不发光 */
.og-status-dot {
	display: inline-block;
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background: var(--og-positive);
	flex: none;
}

.login-aside-foot {
	font-size: 12px;
	color: var(--og-text-muted-dark);
}

/* --- 右侧登录区 ---------------------------------------------------------- */
.login-main {
	display: flex;
	align-items: center;
	justify-content: center;
	flex: 1 1 auto;
	padding: var(--og-space-8);
}

.login-card {
	width: 100%;
	max-width: 400px;
	padding: var(--og-space-8);
	background: var(--og-ink-025);
	border: 1px solid var(--og-hairline);
	border-radius: var(--og-radius-panel);
	box-shadow: var(--og-shadow-md);
}

.login-card-header {
	margin-bottom: var(--og-space-8);
}

.login-card-title {
	margin: 0;
	color: var(--og-text-primary);
	font-size: 24px;
	line-height: 1.3;
	font-weight: 600;
	letter-spacing: -0.01em;
}

.login-card-subtitle {
	margin: var(--og-space-2) 0 0;
	color: var(--og-text-secondary);
	font-size: 13px;
	line-height: 1.6;
}

.login-card-footer {
	display: flex;
	justify-content: center;
	margin-top: var(--og-space-6);
}

.login-card-footer-tip {
	margin: 0;
	font-size: 12px;
	line-height: 1.6;
	color: var(--og-text-muted);
}

/* 窄屏：品牌区收起，单卡居中 */
@media screen and (max-width: 900px) {
	.login-aside {
		display: none;
	}
	.login-main {
		padding: var(--og-space-6);
	}
}
</style>
