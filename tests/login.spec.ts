import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { Session } from '/@/utils/storage';
import { mountPage } from './helpers';

const mocks = vi.hoisted(() => ({
	getCaptcha: vi.fn(),
	signIn: vi.fn(),
	signInMfa: vi.fn(),
	initRoutes: vi.fn(),
}));

vi.mock('/@/api/login', () => ({
	useCaptchaApi: () => ({ getCaptcha: mocks.getCaptcha }),
	useLoginApi: () => ({ signIn: mocks.signIn, signInMfa: mocks.signInMfa, signOut: vi.fn() }),
	userInfoApi: () => ({ getOpsUserInfo: vi.fn() }),
}));

vi.mock('/@/router/backEnd', () => ({
	initBackEndControlRoutes: mocks.initRoutes,
}));

import Account from '/@/views/login/component/account.vue';

describe('登录页主链路', () => {
	let wrapper: any;

	beforeEach(() => {
		Session.clear();
		mocks.getCaptcha.mockReset().mockResolvedValue({ captchaEnabled: false });
		mocks.signIn.mockReset();
		mocks.signInMfa.mockReset();
		mocks.initRoutes.mockReset().mockResolvedValue(false);
	});

	afterEach(() => {
		wrapper?.unmount();
		wrapper = null;
		Session.clear();
	});

	it('输入用户名密码登录成功后保存 token 并跳转首页', async () => {
		mocks.signIn.mockResolvedValue({ code: 200, token: 'jwt-token-1' });
		const mounted = await mountPage(Account, { path: '/login' });
		wrapper = mounted.wrapper;
		await flushPromises();

		const inputs = wrapper.findAll('input');
		await inputs[0].setValue('admin');
		await inputs[1].setValue('secret-pass');
		await wrapper.find('.login-content-submit').trigger('click');
		await flushPromises();

		expect(mocks.signIn).toHaveBeenCalledWith({ username: 'admin', password: 'secret-pass' });
		expect(mounted.router.currentRoute.value.path).toBe('/');
	});

	it('已绑定 MFA 的用户进入二次验证并提交动态码', async () => {
		mocks.signIn.mockResolvedValue({ code: 200, mfaRequired: true, preToken: 'pre-token-1' });
		mocks.signInMfa.mockResolvedValue({ code: 200, token: 'jwt-token-mfa' });
		const mounted = await mountPage(Account, { path: '/login' });
		wrapper = mounted.wrapper;
		await flushPromises();

		const inputs = wrapper.findAll('input');
		await inputs[1].setValue('secret-pass');
		await wrapper.find('.login-content-submit').trigger('click');
		await flushPromises();

		expect(mocks.signInMfa).not.toHaveBeenCalled();
		expect(wrapper.text()).toContain('二次验证');

		const codeInput = wrapper.find('input');
		await codeInput.setValue('123456');
		const submit = wrapper.findAll('button').find((b: any) => b.text().includes('验证并登录'));
		expect(submit).toBeTruthy();
		await submit!.trigger('click');
		await flushPromises();

		expect(mocks.signInMfa).toHaveBeenCalledWith({ preToken: 'pre-token-1', code: '123456', recovery: '' });
		expect(mounted.router.currentRoute.value.path).toBe('/');
	});
});
