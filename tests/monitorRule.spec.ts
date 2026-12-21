import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { nextTick } from 'vue';
import request from '/@/utils/request';
import { mountPage } from './helpers';

vi.mock('/@/utils/request', () => ({ default: vi.fn() }));

import MonitorRule from '/@/views/monitor/rule/index.vue';

const mockedRequest = request as unknown as ReturnType<typeof vi.fn>;

const rules = [
	{
		id: 5,
		name: 'CPU 过高',
		metric: 'cpu_usage',
		promQl: 'cpu_usage > 90',
		operator: '>',
		threshold: 90,
		severity: 1,
		forSec: 60,
		cooldownSec: 300,
		silenceUntil: 0,
		muted: '0',
		channelIds: '1',
		enabled: '1',
		createBy: 'admin',
		updateBy: 'admin',
	},
];

describe('监控告警规则主链路', () => {
	let wrapper: any;

	beforeEach(() => {
		mockedRequest.mockReset().mockImplementation(async (config: any) => {
			switch (config.url) {
				case '/api/monitor/rule/page':
					return { code: 200, data: rules, total: rules.length };
				case '/api/monitor/channel/options':
					return { code: 200, data: [{ id: 1, name: '运维群', type: 2, enabled: '1' }] };
				case '/api/monitor/rule/test':
					return {
						code: 200,
						data: { expression: 'cpu_usage > 90', hit: 1, matched: 2, values: [95.5, 0.5], message: '试算完成' },
					};
				default:
					return { code: 200, data: [] };
			}
		});
	});

	afterEach(() => {
		wrapper?.unmount();
		wrapper = null;
	});

	it('加载告警规则并解析通知渠道名称', async () => {
		const mounted = await mountPage(MonitorRule);
		wrapper = mounted.wrapper;
		await flushPromises();

		expect(mockedRequest).toHaveBeenCalledWith(
			expect.objectContaining({ url: '/api/monitor/rule/page', method: 'post' })
		);
		const text = wrapper.text();
		expect(text).toContain('CPU 过高');
		expect(text).toContain('cpu_usage > 90');
		expect(text).toContain('运维群');
		expect(text).toContain('紧急');
	});

	it('打开试算弹窗并执行试算展示命中结果', async () => {
		const mounted = await mountPage(MonitorRule);
		wrapper = mounted.wrapper;
		await flushPromises();

		const testBtn = wrapper.findAll('button').find((b: any) => b.text().trim() === '试算');
		expect(testBtn).toBeTruthy();
		await testBtn!.trigger('click');
		await nextTick();
		await flushPromises();

		expect(wrapper.text()).toContain('规则试算');
		const runBtn = wrapper.findAll('button').find((b: any) => b.text().includes('执行试算'));
		expect(runBtn).toBeTruthy();
		await runBtn!.trigger('click');
		await flushPromises();
		await nextTick();

		expect(mockedRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				url: '/api/monitor/rule/test',
				data: expect.objectContaining({ promQl: 'cpu_usage > 90', operator: '>', threshold: 90 }),
			})
		);
		expect(wrapper.text()).toContain('命中 1 / 2 条序列');
	});
});
