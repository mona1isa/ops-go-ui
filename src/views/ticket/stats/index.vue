<template>
	<div class="layout-padding">
		<div class="layout-padding-view layout-padding-auto ticket-page">
			<el-card shadow="hover">
				<div class="app-search mb15">
					<span class="toolbar-label">时间范围</span>
					<el-radio-group v-model="quickDays" size="small" class="ml10" @change="onQuickChange">
						<el-radio-button :value="7">近 7 天</el-radio-button>
						<el-radio-button :value="30">近 30 天</el-radio-button>
						<el-radio-button :value="90">近 90 天</el-radio-button>
					</el-radio-group>
					<el-date-picker
						v-model="dateRange"
						type="daterange"
						range-separator="至"
						start-placeholder="开始日期"
						end-placeholder="结束日期"
						value-format="YYYY-MM-DD"
						style="width: 260px; margin-left: 10px"
						@change="onDateChange"
					/>
					<el-select v-if="canUseTypeOptions" v-model="typeId" size="default" placeholder="工单类型" style="max-width: 150px; margin-left: 10px" clearable>
						<el-option v-for="item in typeOptions" :key="item.id" :label="item.name" :value="item.id" />
					</el-select>
					<el-button size="default" plain type="primary" class="ml10" :loading="loading" @click="loadAll">
						<el-icon><ele-Search /></el-icon>
						查询
					</el-button>
					<span class="toolbar-hint">统计口径：提交时间落入所选时间范围</span>
				</div>

				<div class="stats-cards" v-loading="loading">
					<div v-for="card in metricCards" :key="card.label" class="metric-card">
						<div class="metric-label">{{ card.label }}</div>
						<div class="metric-value og-num" :class="card.tone">
							{{ card.value }}<span v-if="card.unit" class="metric-unit">{{ card.unit }}</span>
						</div>
					</div>
				</div>

				<el-empty v-if="!loading && overview.total === 0" description="当前时间范围内暂无工单数据" :image-size="72" class="empty-block" />
				<template v-else>
					<div class="chart-grid mb15">
						<div class="chart-card">
							<div class="chart-title">按状态分布</div>
							<div ref="statusChartRef" class="chart-box"></div>
						</div>
						<div class="chart-card">
							<div class="chart-head">
								<div class="chart-title">按类型分布</div>
								<el-radio-group v-model="barMetric" size="small" @change="renderTypeChart">
									<el-radio-button value="count">工单数</el-radio-button>
									<el-radio-button value="avgHandleHours">平均处理时长</el-radio-button>
								</el-radio-group>
							</div>
							<div ref="typeChartRef" class="chart-box"></div>
						</div>
					</div>

					<div class="chart-card mb15">
						<div class="chart-head">
							<div class="chart-title">每日新建 / 完成趋势</div>
							<span class="chart-meta">{{ rangeText }}</span>
						</div>
						<template v-if="hasTrendPermission">
							<div v-if="trendEmpty" class="chart-empty">当前时间范围内暂无趋势数据</div>
							<div v-else ref="trendChartRef" class="chart-box chart-box-wide"></div>
						</template>
						<div v-else class="chart-empty">当前账号没有工单趋势统计权限（ticket:stats:trend），趋势图已隐藏。</div>
					</div>
				</template>

				<div class="section">
					<div class="section-title">按类型明细</div>
					<el-table :data="overview.byType || []" style="width: 100%">
						<template #empty>
							<el-empty :image-size="64" description="暂无数据" />
						</template>
						<el-table-column prop="typeName" label="类型" min-width="140" show-overflow-tooltip />
						<el-table-column prop="count" label="工单数" width="100" />
						<el-table-column prop="overdueCount" label="超时数" width="100" />
						<el-table-column label="平均审批时长（h）" width="150">
							<template #default="scope">{{ formatNumber2(scope.row.avgApproveHours) }}</template>
						</el-table-column>
						<el-table-column label="平均处理时长（h）" width="150">
							<template #default="scope">{{ formatNumber2(scope.row.avgHandleHours) }}</template>
						</el-table-column>
					</el-table>
				</div>
			</el-card>
		</div>
	</div>
</template>

<script setup lang="ts" name="ticketStatsIndex">
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import * as echarts from 'echarts';
import { dayjs } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import type { TicketStatsPayload } from '/@/api/ticket';
import { useUserInfo } from '/@/stores/userInfo';
import type { TicketStatsOverviewType, TicketStatsTrendType, TicketTypeOptionType } from '/@/types/views';
import {
	formatNumber2,
	TICKET_STATUS_OPTIONS,
} from '/@/views/ticket/components/dict';
import { hasTicketPerm } from '/@/views/ticket/components/ticketActions';

const ticketApi = useTicketApi();
const storesUserInfo = useUserInfo();

const createOverview = (): TicketStatsOverviewType => ({
	total: 0,
	openCount: 0,
	completedCount: 0,
	rejectedCount: 0,
	cancelledCount: 0,
	closedCount: 0,
	overdueOpenCount: 0,
	overdueCompletedCount: 0,
	avgApproveHours: 0,
	avgHandleHours: 0,
	byStatus: [],
	byType: [],
});

const overview = ref<TicketStatsOverviewType>(createOverview());
const trend = ref<TicketStatsTrendType>({ days: [], created: [], completed: [] });
const typeOptions = ref<TicketTypeOptionType[]>([]);
const loading = ref(false);
const quickDays = ref(30);
const dateRange = ref<[string, string] | null>(null);
const typeId = ref<number | undefined>(undefined);
const barMetric = ref<'count' | 'avgHandleHours'>('count');

const statusChartRef = ref<HTMLElement>();
const typeChartRef = ref<HTMLElement>();
const trendChartRef = ref<HTMLElement>();
let statusChart: any = null;
let typeChart: any = null;
let trendChart: any = null;

const STATUS_COLORS: Record<string, string> = {
	draft: '#94a3b8',
	pending: '#d97706',
	approving: '#2f6feb',
	approved: '#16a34a',
	rejected: '#dc2626',
	executing: '#b45309',
	completed: '#15803d',
	closed: '#64748b',
	cancelled: '#cbd5e1',
};

const hasTrendPermission = computed(() => {
	const info = storesUserInfo.userInfos;
	const perms = info.authBtnList || [];
	return info.username === 'admin' || Number(info.id) === 1 || perms.includes('ticket:stats:trend');
});
const canUseTypeOptions = computed(() => hasTicketPerm('ticket:type:options'));

const metricCards = computed(() => {
	const o = overview.value;
	return [
		{ label: '工单总数', value: o.total, tone: 'is-primary', unit: '' },
		{ label: '处理中', value: o.openCount, tone: '', unit: '' },
		{ label: '已完成', value: o.completedCount, tone: '', unit: '' },
		{ label: '已驳回', value: o.rejectedCount, tone: '', unit: '' },
		{ label: '已取消', value: o.cancelledCount, tone: '', unit: '' },
		{ label: '未终结超时', value: o.overdueOpenCount, tone: o.overdueOpenCount > 0 ? 'is-danger' : '', unit: '' },
		{ label: '超时完成', value: o.overdueCompletedCount, tone: o.overdueCompletedCount > 0 ? 'is-warning' : '', unit: '' },
		{ label: '平均审批时长', value: formatNumber2(o.avgApproveHours), tone: '', unit: '小时' },
		{ label: '平均处理时长', value: formatNumber2(o.avgHandleHours), tone: '', unit: '小时' },
	];
});

const rangeText = computed(() => {
	if (dateRange.value && dateRange.value.length === 2) return `${dateRange.value[0]} 至 ${dateRange.value[1]}`;
	return `近 ${quickDays.value} 天`;
});

const trendEmpty = computed(() => {
	const t = trend.value;
	if (!t.days || t.days.length === 0) return true;
	const createdSum = (t.created || []).reduce((sum, n) => sum + Number(n || 0), 0);
	const completedSum = (t.completed || []).reduce((sum, n) => sum + Number(n || 0), 0);
	return createdSum === 0 && completedSum === 0;
});

const buildQuery = (): TicketStatsPayload => {
	const query: TicketStatsPayload = {};
	if (dateRange.value && dateRange.value.length === 2) {
		query.startAt = dayjs(dateRange.value[0]).startOf('day').unix();
		query.endAt = dayjs(dateRange.value[1]).endOf('day').unix();
	} else {
		const end = dayjs().endOf('day');
		const start = dayjs()
			.subtract(Math.max(quickDays.value, 1) - 1, 'day')
			.startOf('day');
		query.startAt = start.unix();
		query.endAt = end.unix();
	}
	if (typeId.value) query.typeId = typeId.value;
	return query;
};

const baseTextStyle = { color: '#7b8698', fontSize: 12 };
const splitLineStyle = { lineStyle: { color: '#eceff4' } };

const renderStatusChart = () => {
	const el = statusChartRef.value;
	if (!el) return;
	statusChart?.dispose();
	statusChart = markRaw(echarts.init(el));
	const byStatus = overview.value.byStatus || [];
	const data = TICKET_STATUS_OPTIONS.map((item) => ({
		name: item.label,
		value: byStatus.find((s) => s.status === item.value)?.count || 0,
		itemStyle: { color: STATUS_COLORS[item.value] || '#94a3b8' },
	})).filter((item) => item.value > 0);
	statusChart.setOption({
		tooltip: { trigger: 'item' },
		legend: {
			type: 'scroll',
			bottom: 0,
			itemWidth: 10,
			itemHeight: 10,
			textStyle: baseTextStyle,
		},
		series: [
			{
				type: 'pie',
				radius: ['46%', '68%'],
				center: ['50%', '44%'],
				avoidLabelOverlap: true,
				itemStyle: { borderColor: '#ffffff', borderWidth: 1, borderRadius: 4 },
				label: { show: false },
				emphasis: { scale: false },
				data,
			},
		],
	});
};

const renderTypeChart = () => {
	const el = typeChartRef.value;
	if (!el) return;
	typeChart?.dispose();
	typeChart = markRaw(echarts.init(el));
	const rows = overview.value.byType || [];
	const isCount = barMetric.value === 'count';
	typeChart.setOption({
		tooltip: {
			trigger: 'axis',
			axisPointer: { type: 'shadow' },
			valueFormatter: (value: any) => (isCount ? `${value} 个` : `${Number(value).toFixed(2)} 小时`),
		},
		grid: { left: 56, right: 24, top: 30, bottom: 48 },
		xAxis: {
			type: 'category',
			data: rows.map((item) => item.typeName || `#${item.typeId}`),
			axisLabel: { ...baseTextStyle, interval: 0, rotate: rows.length > 5 ? 24 : 0 },
			axisLine: { lineStyle: { color: '#e2e8f0' } },
			axisTick: { show: false },
		},
		yAxis: {
			type: 'value',
			name: isCount ? '工单数' : '小时',
			nameTextStyle: baseTextStyle,
			axisLabel: baseTextStyle,
			splitLine: splitLineStyle,
		},
		series: [
			{
				name: isCount ? '工单数' : '平均处理时长',
				type: 'bar',
				barMaxWidth: 30,
				itemStyle: { color: '#2f6feb', borderRadius: [4, 4, 0, 0] },
				label: { show: rows.length <= 8, position: 'top', color: '#556070', fontSize: 12 },
				data: rows.map((item) => (isCount ? item.count : Number(item.avgHandleHours.toFixed(2)))),
			},
		],
	});
};

const renderTrendChart = () => {
	const el = trendChartRef.value;
	if (!el) return;
	trendChart?.dispose();
	trendChart = markRaw(echarts.init(el));
	const t = trend.value;
	trendChart.setOption({
		tooltip: { trigger: 'axis' },
		legend: { bottom: 0, itemWidth: 10, itemHeight: 10, textStyle: baseTextStyle, data: ['新建', '完成'] },
		grid: { left: 48, right: 24, top: 30, bottom: 48 },
		xAxis: {
			type: 'category',
			boundaryGap: false,
			data: t.days || [],
			axisLabel: baseTextStyle,
			axisLine: { lineStyle: { color: '#e2e8f0' } },
			axisTick: { show: false },
		},
		yAxis: {
			type: 'value',
			minInterval: 1,
			axisLabel: baseTextStyle,
			splitLine: splitLineStyle,
		},
		series: [
			{
				name: '新建',
				type: 'line',
				symbol: 'none',
				lineStyle: { width: 2, color: '#2f6feb' },
				itemStyle: { color: '#2f6feb' },
				data: t.created || [],
			},
			{
				name: '完成',
				type: 'line',
				symbol: 'none',
				lineStyle: { width: 2, color: '#16a34a' },
				itemStyle: { color: '#16a34a' },
				data: t.completed || [],
			},
		],
	});
};

const renderCharts = () => {
	renderStatusChart();
	renderTypeChart();
	renderTrendChart();
};

const onResize = () => {
	statusChart?.resize();
	typeChart?.resize();
	trendChart?.resize();
};

const loadTypeOptions = async () => {
	if (!canUseTypeOptions.value) return;
	try {
		const res = await ticketApi.getTypeOptions();
		if (res && res.code === 200) typeOptions.value = res.data || [];
	} catch (error) {
		// 降级为无类型筛选
	}
};

const loadAll = async () => {
	if (loading.value) return;
	loading.value = true;
	const query = buildQuery();
	try {
		const ovRes = await ticketApi.getStatsOverview(query);
		if (ovRes && ovRes.code === 200) {
			overview.value = { ...createOverview(), ...(ovRes.data || {}) };
		}
	} catch (error) {
		// 拦截器已提示
	}
	if (hasTrendPermission.value) {
		try {
			const trRes = await ticketApi.getStatsTrend(query);
			if (trRes && trRes.code === 200) {
				trend.value = {
					days: trRes.data?.days || [],
					created: trRes.data?.created || [],
					completed: trRes.data?.completed || [],
				};
			}
		} catch (error) {
			trend.value = { days: [], created: [], completed: [] };
		}
	} else {
		trend.value = { days: [], created: [], completed: [] };
	}
	loading.value = false;
	await nextTick();
	renderCharts();
};

const onQuickChange = () => {
	dateRange.value = null;
	loadAll();
};

const onDateChange = () => {
	// 自定义时间范围优先于快捷天数；清空后回落到快捷天数
	loadAll();
};

onMounted(async () => {
	await loadTypeOptions();
	window.addEventListener('resize', onResize);
	await loadAll();
});

onBeforeUnmount(() => {
	window.removeEventListener('resize', onResize);
	statusChart?.dispose();
	typeChart?.dispose();
	trendChart?.dispose();
	statusChart = null;
	typeChart = null;
	trendChart = null;
});
</script>

<style scoped lang="scss">
.layout-padding-view {
	overflow-y: auto;
}

.ticket-page {
	> * {
		flex-shrink: 0;
		min-height: max-content;
	}
}

.toolbar-label {
	font-size: 13px;
	color: var(--el-text-color-secondary);
}

.toolbar-hint {
	margin-left: 12px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.stats-cards {
	display: grid;
	grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
	gap: 12px;
	margin-bottom: 16px;
}

.metric-card {
	background: var(--el-fill-color-light);
	border: 1px solid var(--og-hairline, var(--el-border-color-lighter));
	border-radius: 8px;
	padding: 12px 14px;
	min-height: 74px;
}

.metric-label {
	font-size: 12px;
	line-height: 1.5;
	color: var(--el-text-color-secondary);
}

.metric-value {
	margin-top: 6px;
	font-size: 22px;
	line-height: 1.3;
	font-weight: 600;
	color: var(--el-text-color-primary);

	&.is-primary {
		color: var(--og-accent, var(--el-color-primary));
	}

	&.is-danger {
		color: var(--og-negative, var(--el-color-danger));
	}

	&.is-warning {
		color: var(--og-warning, var(--el-color-warning));
	}
}

.metric-unit {
	margin-left: 4px;
	font-size: 12px;
	font-weight: 400;
	color: var(--el-text-color-secondary);
}

.empty-block {
	padding: 24px 0;
}

.chart-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 12px;
}

@media (max-width: 900px) {
	.chart-grid {
		grid-template-columns: 1fr;
	}
}

.chart-card {
	border: 1px solid var(--og-hairline, var(--el-border-color-lighter));
	border-radius: 8px;
	padding: 12px 14px;
	background: var(--el-bg-color);
	min-width: 0;
}

.chart-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	margin-bottom: 8px;
}

.chart-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
}

.chart-meta {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.chart-box {
	width: 100%;
	height: 280px;
}

.chart-box-wide {
	height: 300px;
}

.chart-empty {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 140px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.section {
	margin-top: 4px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin-bottom: 8px;
}
</style>
