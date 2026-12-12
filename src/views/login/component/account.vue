<template>
	<el-form size="large" class="login-content-form">
		<template v-if="!mfa.step">
		<el-form-item class="login-animation1">
			<el-input text :placeholder="$t('message.account.accountPlaceholder1')" v-model="state.ruleForm.username" clearable autocomplete="off" aria-label="用户名">
				<template #prefix>
					<el-icon class="el-input__icon"><ele-User /></el-icon>
				</template>
			</el-input>
		</el-form-item>
		<el-form-item class="login-animation2">
			<el-input
				:type="state.isShowPassword ? 'text' : 'password'"
				:placeholder="$t('message.account.accountPlaceholder2')"
				v-model="state.ruleForm.password"
				autocomplete="off"
					aria-label="密码"
			>
				<template #prefix>
					<el-icon class="el-input__icon"><ele-Unlock /></el-icon>
				</template>
				<template #suffix>
					<i
						class="iconfont el-input__icon login-content-password"
						:class="state.isShowPassword ? 'icon-yincangmima' : 'icon-xianshimima'"
						@click="state.isShowPassword = !state.isShowPassword"
					>
					</i>
				</template>
			</el-input>
		</el-form-item>
		<el-form-item class="login-animation3" v-if="captchaEnabled">
			<el-col :span="15">
				<el-input
					text
					maxlength="4"
					:placeholder="$t('message.account.accountPlaceholder3')"
					v-model="state.ruleForm.code"
					clearable
					autocomplete="off"
					aria-label="验证码"
				>
					<template #prefix>
						<el-icon class="el-input__icon"><ele-Position /></el-icon>
					</template>
				</el-input>
			</el-col>
			<el-col :span="1"></el-col>
			<el-col :span="8">
				<el-button class="login-content-code" v-waves @click="getCaptchaCode">
					<img class="login-content-code-img" :src="captcha.img" style="max-width: 100%; height: auto;" />
				</el-button>
			</el-col>
		</el-form-item>
		<el-form-item class="login-animation4">
			<el-button type="primary" class="login-content-submit" v-waves @click="onSignIn" :loading="state.loading.signIn">
				<span>{{ $t('message.account.accountBtnText') }}</span>
			</el-button>
		</el-form-item>
		</template>

		<!-- MFA 第二步：动态验证码 / 恢复码 -->
		<template v-else>
			<el-form-item class="login-animation1">
				<div class="login-mfa-title">二次验证{{ mfa.useRecovery ? '（恢复码）' : '' }}</div>
			</el-form-item>
			<el-form-item class="login-animation2">
				<el-input
					text
					:maxlength="mfa.useRecovery ? 18 : 6"
					:placeholder="mfa.useRecovery ? '请输入恢复码' : '请输入认证器 6 位动态码'"
					v-model="mfa.code"
					clearable
					autocomplete="off"
					:aria-label="mfa.useRecovery ? '恢复码' : '动态验证码'"
				>
					<template #prefix>
						<el-icon class="el-input__icon"><ele-Lock /></el-icon>
					</template>
				</el-input>
			</el-form-item>
			<el-form-item class="login-animation3">
				<el-button type="primary" class="login-content-submit" v-waves @click="onMfaSignIn" :loading="mfa.loading">
					<span>验证并登录</span>
				</el-button>
			</el-form-item>
			<div class="login-mfa-links">
				<el-link type="primary" :underline="false" @click="onToggleRecovery">{{ mfa.useRecovery ? '使用动态码' : '使用恢复码' }}</el-link>
				<el-link type="info" :underline="false" @click="onCancelMfa">返回重新登录</el-link>
			</div>
		</template>
	</el-form>
</template>

<script setup lang="ts" name="loginAccount">
import { reactive, ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useI18n } from 'vue-i18n';
import Cookies from 'js-cookie';
// import { storeToRefs } from 'pinia';
// import { useThemeConfig } from '/@/stores/themeConfig';
import { initBackEndControlRoutes } from '/@/router/backEnd';
import { Session } from '/@/utils/storage';
import { formatAxis } from '/@/utils/formatTime';
import { NextLoading } from '/@/utils/loading';
import { useCaptchaApi, useLoginApi } from '/@/api/login';

// 定义变量内容
const { t } = useI18n();
// const storesThemeConfig = useThemeConfig();
// const { themeConfig } = storeToRefs(storesThemeConfig);
const route = useRoute();
const router = useRouter();
const state = reactive({
	isShowPassword: false,
	ruleForm: {
		username: 'admin',
		password: '',
		code: '',
		uuid: '',
	},
	loading: {
		signIn: false,
	},
});

// MFA 二次验证状态
const mfa = reactive({
	step: false,
	loading: false,
	preToken: '',
	code: '',
	useRecovery: false,
});

// 定义验证码
const captcha = reactive({
	code: 0,
	img: '',
	uuid: '',
});

// 验证码开关
const captchaEnabled = ref(false);

const captchaApi = useCaptchaApi();

// 页面加载完毕，获取验证码
onMounted(() => {
	getCaptchaCode();

	// 监听Enter键登录
	window.addEventListener('keydown', handleEnterKey);
});

// 处理 Enter 键事件
const handleEnterKey = (event: KeyboardEvent) => {
	if (event.key === 'Enter') {
		if (mfa.step) {
			onMfaSignIn();
		} else {
			onSignIn();
		}
	}
};

// 页面卸载，移除事件监听
onUnmounted(() => {
	window.removeEventListener('keydown', handleEnterKey);
});

// 时间获取
const currentTime = computed(() => {
	return formatAxis(new Date());
});

// 获取验证码
const getCaptchaCode = async () => {
	const response = await captchaApi.getCaptcha();
	captchaEnabled.value = response.captchaEnabled === true;
	if (captchaEnabled.value) {
		captcha.code = response.code;
		captcha.img = "data:image/png;base64," + response.img;
		state.ruleForm.uuid = response.uuid;
	} else {
		captcha.img = '';
		state.ruleForm.uuid = '';
		state.ruleForm.code = '';
	}
};

// 登录
const onSignIn = async () => {
	state.loading.signIn = true;
	try {
		const loginData: any = {
			username: state.ruleForm.username,
			password: state.ruleForm.password,
		};
		if (captchaEnabled.value) {
			loginData.code = state.ruleForm.code;
			loginData.uuid = state.ruleForm.uuid;
		}
		const response = await useLoginApi().signIn(loginData);
		if (response.code === 200) {
			// 已绑定 MFA：进入第二步，不存 token、不加载路由
			if (response.mfaRequired === true) {
				mfa.step = true;
				mfa.preToken = response.preToken || '';
				mfa.code = '';
				mfa.useRecovery = false;
				state.loading.signIn = false;
				return;
			}
			// 存储 token 到浏览器缓存
			Session.set('token', response.token);
			// 模拟数据，对接接口时，记得删除多余代码及对应依赖的引入。用于 `/src/stores/userInfo.ts` 中不同用户登录判断（模拟数据）
			Cookies.set('username', state.ruleForm.username);
			state.loading.signIn = false;
		}

		// 模拟后端控制路由，isRequestRoutes 为 true，则开启后端控制路由
		// 添加完动态路由，再进行 router 跳转，否则可能报错 No match found for location with path "/"
		const isNoPower = await initBackEndControlRoutes();
		// 执行完 initBackEndControlRoutes，再执行 signInSuccess；强制 MFA 未绑定用户引导至绑定页
		signInSuccess(isNoPower, response.bindRequired === true);
	} catch (error: any) {
		// 400 错误（密码/验证码等）由 axios 拦截器统一提示，这里仅恢复按钮与验证码
		state.loading.signIn = false;
		if (captchaEnabled.value) {
			getCaptchaCode();
		}
	}
};

// MFA 第二步提交
const onMfaSignIn = async () => {
	if (!mfa.code || mfa.code.trim().length === 0) {
		ElMessage.warning(mfa.useRecovery ? '请输入恢复码' : '请输入 6 位动态码');
		return;
	}
	mfa.loading = true;
	try {
		const response = await useLoginApi().signInMfa({
			preToken: mfa.preToken,
			code: mfa.useRecovery ? '' : mfa.code.trim(),
			recovery: mfa.useRecovery ? mfa.code.trim() : '',
		});
		if (response.code === 200 && response.token) {
			Session.set('token', response.token);
			Cookies.set('username', state.ruleForm.username);
			mfa.step = false;
			const isNoPower = await initBackEndControlRoutes();
			signInSuccess(isNoPower);
		}
	} catch (error: any) {
		// 动态码错误由拦截器提示，票据作废时退回第一步
		if (String(error?.message || '').indexOf('重新登录') > -1) {
			cancelMfa();
		}
	} finally {
		mfa.loading = false;
	}
};

const cancelMfa = () => {
	mfa.step = false;
	mfa.preToken = '';
	mfa.code = '';
	mfa.useRecovery = false;
	if (captchaEnabled.value) {
		getCaptchaCode();
	}
};

const onCancelMfa = () => cancelMfa();

const onToggleRecovery = () => {
	mfa.useRecovery = !mfa.useRecovery;
	mfa.code = '';
};

// 登录成功后的跳转
const signInSuccess = (isNoPower: boolean | undefined, bindRequired = false) => {
	if (isNoPower) {
		ElMessage.warning('抱歉，您没有登录权限');
		Session.clear();
	} else {
		// 初始化登录成功时间问候语
		let currentTimeInfo = currentTime.value;
		// 登录成功，跳到转首页
		// 如果是复制粘贴的路径，非首页/登录页，那么登录成功后重定向到对应的路径中
		if (bindRequired) {
			// 系统强制 MFA 且尚未绑定：登录后直接引导到个人中心绑定页
			router.push({ path: '/personal', query: { tab: 'mfa', guide: '1' } });
		} else if (route.query?.redirect) {
			router.push({
				path: <string>route.query?.redirect,
				query: Object.keys(<string>route.query?.params).length > 0 ? JSON.parse(<string>route.query?.params) : '',
			});
		} else {
			router.push('/');
		}
		// 登录成功提示
		const signInText = t('message.signInText');
		ElMessage.success(`${currentTimeInfo}，${signInText}`);
		// 添加 loading，防止第一次进入界面时出现短暂空白
		NextLoading.start();
	}
	state.loading.signIn = false;
};
</script>

<style scoped lang="scss">
/* 安静的表单：实心输入框、单一强调按钮，去除逐项入场与渐变。 */
.login-content-form {
	:deep(.el-form-item__content) {
		line-height: normal;
	}
	:deep(.el-form-item) {
		margin-bottom: var(--og-space-4);
	}
	:deep(.el-input__wrapper) {
		background: var(--og-ink-025);
		border: 1px solid var(--og-hairline-strong);
		border-radius: var(--og-radius-control);
		box-shadow: none;
		padding: var(--og-space-1) var(--og-space-3);
		transition: border-color var(--og-duration-fast) var(--og-ease);
		&:hover {
			border-color: var(--og-accent);
		}
		&.is-focus {
			border-color: var(--og-accent);
			box-shadow: 0 0 0 2px var(--og-accent-soft);
		}
	}
	:deep(.el-input__inner) {
		height: 40px;
		font-size: 14px;
		font-weight: 400;
		color: var(--og-text-primary);
		&::placeholder {
			color: var(--og-text-muted);
		}
	}
	:deep(.el-input__prefix),
	:deep(.el-input__suffix) {
		color: var(--og-text-muted);
	}
	.login-mfa-title {
		width: 100%;
		font-size: 16px;
		font-weight: 500;
		color: var(--og-text-primary);
	}
	.login-mfa-links {
		display: flex;
		justify-content: space-between;
		padding: 0 var(--og-space-1);
		font-size: 13px;
	}
	.login-content-password {
		display: inline-block;
		width: 20px;
		cursor: pointer;
		transition: color var(--og-duration-fast) var(--og-ease);
		&:hover {
			color: var(--og-accent);
		}
	}
	.login-content-code {
		width: 100%;
		height: 40px;
		padding: 0;
		border: 1px solid var(--og-hairline-strong);
		border-radius: var(--og-radius-control);
		background-color: var(--og-ink-100);
		--el-button-bg-color: transparent;
		--el-button-border-color: transparent;
		--el-button-hover-bg-color: transparent;
		--el-button-hover-border-color: transparent;
		--el-button-focus-bg-color: transparent;
		--el-button-focus-border-color: transparent;
		.login-content-code-img {
			max-width: 100%;
			height: 38px;
			border-radius: var(--og-radius-control);
			display: block;
			margin: auto;
		}
	}
	.login-content-submit {
		display: block;
		width: 100%;
		height: 44px;
		margin: var(--og-space-6) 0 0;
		padding: 0;
		border: none;
		border-radius: var(--og-radius-control);
		background: var(--og-accent);
		color: var(--og-accent-on);
		font-size: 15px;
		font-weight: 500;
		transition: background var(--og-duration-fast) var(--og-ease), transform var(--og-duration-fast) var(--og-ease);
		--el-button-bg-color: var(--og-accent);
		--el-button-border-color: var(--og-accent);
		--el-button-hover-bg-color: var(--og-accent-hover);
		--el-button-hover-border-color: var(--og-accent-hover);
		--el-button-text-color: var(--og-accent-on);
		--el-button-hover-text-color: var(--og-accent-on);
		&:hover,
		&:focus {
			background: var(--og-accent-hover);
		}
		&:active {
			transform: scale(0.99);
			background: var(--og-accent-active);
		}
	}
}
</style>
