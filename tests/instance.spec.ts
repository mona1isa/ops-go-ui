import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import request from '/@/utils/request';
import { mountPage } from './helpers';

vi.mock('/@/utils/request', () => ({ default: vi.fn() }));

import InstanceIndex from '/@/views/instance/index.vue';

const mockedRequest = request as unknown as ReturnType<typeof vi.fn>;

const hosts = [
	{
		id: 1,
		name: 'web-01',
		spec: '2C4G',
		ip: '10.0.0.1',
		bindingKeys: [],
		onlineStatus: '1',
		status: 1,
		remark: '前端节点',
		createdAt: '2026-12-01T10:00:00+08:00',
	},
	{
		id: 2,
		name: 'db-01',
		spec: '4C8G',
		ip: '10.0.0.2',
		bindingKeys: [],
		onlineStatus: '0',
		status: 1,
		remark: '数据库',
		createdAt: '2026-12-01T10:00:00+08:00',
	},
];

describe('主机列表主链路', () => {
	let wrapper: any;
	let openSpy: any;

	beforeEach(() => {
		mockedRequest.mockReset().mockImplementation(async (config: any) => {
			switch (config.url) {
				case '/api/instance/page':
					return { code: 200, data: { data: hosts, total: hosts.length } };
				case '/api/keys/available/listBy/osType':
					return { code: 200, data: [] };
				default:
					return { code: 200, data: [] };
			}
		});
		openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
	});

	afterEach(() => {
		wrapper?.unmount();
		wrapper = null;
		openSpy?.mockRestore();
	});

	it('加载主机列表并展示名称、IP 与在线状态', async () => {
		const mounted = await mountPage(InstanceIndex);
		wrapper = mounted.wrapper;
		await flushPromises();

		expect(mockedRequest).toHaveBeenCalledWith(expect.objectContaining({ url: '/api/instance/page' }));
		const text = wrapper.text();
		expect(text).toContain('web-01');
		expect(text).toContain('db-01');
		expect(text).toContain('10.0.0.1');
		expect(text).toContain('在线');
		expect(text).toContain('离线');
	});

	it('按名称查询会带上筛选条件重新请求', async () => {
		const mounted = await mountPage(InstanceIndex);
		wrapper = mounted.wrapper;
		await flushPromises();

		await wrapper.find('input[placeholder="请输入主机名称"]').setValue('web');
		const queryBtn = wrapper.findAll('button').find((b: any) => b.text().includes('查询'));
		await queryBtn!.trigger('click');
		await flushPromises();

		const pageCalls = mockedRequest.mock.calls.filter((call: any) => call[0]?.url === '/api/instance/page');
		expect(pageCalls.length).toBeGreaterThanOrEqual(2);
		expect(pageCalls[pageCalls.length - 1][0].data).toMatchObject({ name: 'web', pageNum: 1 });
	});

	it('点击主机名称在新标签页打开远程连接工作台', async () => {
		const mounted = await mountPage(InstanceIndex);
		wrapper = mounted.wrapper;
		await flushPromises();

		const hostLink = wrapper.findAll('a').find((a: any) => a.text().includes('web-01'));
		expect(hostLink).toBeTruthy();
		await hostLink!.trigger('click');

		expect(openSpy).toHaveBeenCalled();
		const [url, target] = openSpy.mock.calls[openSpy.mock.calls.length - 1];
		expect(String(url)).toContain('sshWorkbench');
		expect(String(url)).toContain('instanceId=1');
		expect(target).toBe('_blank');
	});
});
