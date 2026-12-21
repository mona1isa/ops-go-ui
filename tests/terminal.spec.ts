import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';
import request from '/@/utils/request';
import { Session } from '/@/utils/storage';
import { mountPage } from './helpers';

vi.mock('/@/utils/request', () => ({ default: vi.fn() }));

vi.mock('xterm', () => {
	class Terminal {
		cols = 100;
		rows = 30;
		loadAddon() {}
		open() {}
		writeln() {}
		write() {}
		refresh() {}
		dispose() {}
		onData() {
			return { dispose() {} };
		}
	}
	return { Terminal };
});

vi.mock('xterm-addon-fit', () => ({
	FitAddon: class {
		fit() {}
	},
}));

import TerminalPage from '/@/views/terminal/index.vue';

const mockedRequest = request as unknown as ReturnType<typeof vi.fn>;

class MockWebSocket {
	static CONNECTING = 0;
	static OPEN = 1;
	static CLOSING = 2;
	static CLOSED = 3;
	url: string;
	readyState = 0;
	sent: string[] = [];
	onopen: ((ev: any) => void) | null = null;
	onmessage: ((ev: any) => void) | null = null;
	onerror: ((ev: any) => void) | null = null;
	onclose: ((ev: any) => void) | null = null;
	constructor(url: string) {
		this.url = url;
		sockets.push(this);
	}
	send(data: string) {
		this.sent.push(data);
	}
	close() {
		this.readyState = MockWebSocket.CLOSED;
	}
}

const sockets: MockWebSocket[] = [];

const parsed = (socket: MockWebSocket) => socket.sent.map((s) => JSON.parse(s));

const flushAll = async () => {
	await flushPromises();
	await nextTick();
	await flushPromises();
};

describe('SSH 终端主链路', () => {
	let wrapper: any;
	let container: HTMLDivElement | undefined;

	beforeEach(() => {
		sockets.length = 0;
		Session.clear();
		Session.set('token', 'test-token');
		vi.stubGlobal('WebSocket', MockWebSocket as any);
		mockedRequest.mockReset().mockImplementation(async (config: any) => {
			switch (config.url) {
				case '/api/instance/myInstance':
					return { code: 200, data: { data: [{ id: 7, name: 'web-01' }], total: 1 } };
				case '/api/instance/info/7':
					return { code: 200, data: { id: 7, name: 'web-01' } };
				case '/api/instance/sftp/list':
					return { code: 200, data: { path: '/root', files: [] } };
				default:
					return { code: 200, data: {} };
			}
		});
	});

	afterEach(() => {
		wrapper?.unmount();
		wrapper = null;
		container?.remove();
		container = undefined;
		vi.unstubAllGlobals();
		Session.clear();
	});

	it('按路由主机 ID 建立终端连接，收到凭证后自动发起 SSH 连接并加载 SFTP', async () => {
		const routes = [
			{ path: '/terminal/:id', name: 'terminal', component: { template: '<div />' } },
			{ path: '/home', name: 'home', component: { template: '<div />' } },
			{ path: '/', name: 'root', component: { template: '<div />' } },
		];
		const mounted = await mountPage(TerminalPage, { path: '/terminal/7', routes, attach: true });
		wrapper = mounted.wrapper;
		container = mounted.container;
		await flushAll();

		expect(sockets).toHaveLength(1);
		expect(sockets[0].url).toContain('/api/instance/terminal');
		expect(sockets[0].url).toContain('instanceId=7');
		expect(sockets[0].url).toContain('token=test-token');

		// 服务端先下发凭证列表：单凭证时前端自动发送 connect 消息
		sockets[0].readyState = MockWebSocket.OPEN;
		sockets[0].onopen?.({});
		sockets[0].onmessage?.({
			data: JSON.stringify({
				type: 'credentials',
				payload: { keys: [{ id: 11, name: 'root', user: 'root', type: 1, protocol: 'SSH', port: 22 }] },
			}),
		});
		await flushAll();

		const connectMsg = parsed(sockets[0]).find((m) => m.type === 'connect');
		expect(connectMsg).toMatchObject({ type: 'connect', keyId: 11 });

		// 连接成功：保存会话 ID、下发 resize、拉取 SFTP 目录
		sockets[0].onmessage?.({
			data: JSON.stringify({ type: 'success', data: 'welcome', sessionId: 'sess-1', keyId: 11 }),
		});
		await flushAll();

		expect(parsed(sockets[0]).some((m) => m.type === 'resize')).toBe(true);
		expect(mockedRequest).toHaveBeenCalledWith(
			expect.objectContaining({ url: '/api/instance/sftp/list', method: 'post' })
		);

		// 卸载时通知后端关闭会话
		wrapper.unmount();
		wrapper = null;
		expect(parsed(sockets[0]).some((m) => m.type === 'close')).toBe(true);
	});
});
