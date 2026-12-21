import { defineComponent, h } from 'vue';
import type { App } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import ElementPlus from 'element-plus';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { i18n } from '/@/i18n';
import { directive } from '/@/directive';
import { useUserInfo } from '/@/stores/userInfo';

/** 与 main.ts 对齐的全局插件：权限/波浪指令、Element Plus 图标、SvgIcon 占位 */
const testAppPlugin = {
	install(app: App) {
		directive(app);
		const icons = ElementPlusIconsVue as any;
		for (const key in icons) {
			app.component(`ele-${icons[key].name || key}`, icons[key]);
		}
		app.component('SvgIcon', defineComponent({ name: 'SvgIcon', render: () => h('span') }));
	},
};

const defaultRoutes: RouteRecordRaw[] = [
	{ path: '/', name: 'root', component: { template: '<div />' } },
	{ path: '/home', name: 'home', component: { template: '<div />' } },
	{ path: '/login', name: 'login', component: { template: '<div />' } },
	{ path: '/personal', name: 'personal', component: { template: '<div />' } },
	{ path: '/sshWorkbench', name: 'sshWorkbench', component: { template: '<div />' } },
];

/** 创建独立的 pinia / 内存路由，并把当前用户设为超管（跳过按钮权限移除） */
export async function createTestEnv(options: { path?: string; routes?: RouteRecordRaw[] } = {}) {
	const pinia = createPinia();
	setActivePinia(pinia);
	const userInfo = useUserInfo(pinia);
	userInfo.userInfos.username = 'admin';
	userInfo.userInfos.id = 1;
	userInfo.userInfos.nickname = 'admin';
	userInfo.userInfos.authBtnList = [];

	const router = createRouter({
		history: createMemoryHistory(),
		routes: options.routes?.length ? options.routes : defaultRoutes,
	});
	await router.push(options.path || '/');
	await router.isReady();

	return { pinia, router };
}

/** 挂载页面组件，统一注入 Element Plus、i18n、pinia、内存路由与指令 */
export async function mountPage(
	component: any,
	options: { path?: string; routes?: RouteRecordRaw[]; attach?: boolean } = {}
) {
	const { pinia, router } = await createTestEnv(options);
	let container: HTMLDivElement | undefined;
	if (options.attach) {
		container = document.createElement('div');
		document.body.appendChild(container);
	}
	const wrapper = mount(component, {
		attachTo: container,
		global: {
			plugins: [pinia, ElementPlus, i18n, router, testAppPlugin],
		},
	});
	return { wrapper, pinia, router, container };
}
