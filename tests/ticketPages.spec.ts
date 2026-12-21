import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import request from '/@/utils/request';
import { mountPage } from './helpers';

vi.mock('/@/utils/request', () => ({ default: vi.fn() }));
vi.mock('echarts', () => ({
	init: () => ({ setOption: vi.fn(), resize: vi.fn(), dispose: vi.fn() }),
}));

import TicketMineIndex from '/@/views/ticket/mine/index.vue';
import TicketTodoIndex from '/@/views/ticket/todo/index.vue';
import TicketAllIndex from '/@/views/ticket/all/index.vue';
import TicketTypeIndex from '/@/views/ticket/type/index.vue';
import TicketFlowIndex from '/@/views/ticket/flow/index.vue';
import TicketStatsIndex from '/@/views/ticket/stats/index.vue';

const mockedRequest = request as unknown as ReturnType<typeof vi.fn>;

// 回归：工单页面 setup 阶段不得出现「Cannot access '_' before initialization」（TDZ）
describe('工单页面 setup 挂载', () => {
	let wrapper: any;

	beforeEach(() => {
		mockedRequest.mockReset().mockImplementation(async (config: any) => {
			if (config.url === '/api/ticket/type/options') {
				return { code: 200, data: [{ id: 1, code: 'permission', name: '权限申请', needExecute: '1' }] };
			}
			return { code: 200, data: [], total: 0 };
		});
	});

	afterEach(() => {
		wrapper?.unmount();
		wrapper = null;
	});

	const pages: [string, any, string][] = [
		['我的工单', TicketMineIndex, '/api/ticket/mine/page'],
		['待我审批', TicketTodoIndex, '/api/ticket/todo/page'],
		['全部工单', TicketAllIndex, '/api/ticket/all/page'],
		['工单类型', TicketTypeIndex, '/api/ticket/type/page'],
		['审批流程', TicketFlowIndex, '/api/ticket/flow/page'],
		['工单统计', TicketStatsIndex, '/api/ticket/stats/overview'],
	];

	it.each(pages)('%s 页面正常挂载并请求列表接口', async (_name, component, url) => {
		const mounted = await mountPage(component);
		wrapper = mounted.wrapper;
		await flushPromises();

		expect(wrapper.text()).not.toContain('undefined');
		expect(mockedRequest).toHaveBeenCalledWith(expect.objectContaining({ url }));
	});
});
