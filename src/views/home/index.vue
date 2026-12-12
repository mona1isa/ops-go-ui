<template>
	<div class="home-container layout-pd">
		<!-- 统计：4 个紧凑数字卡，数字为主、图标退到文字角色色 -->
		<el-row :gutter="16" class="mb16">
			<el-col :xs="24" :sm="12" :md="12" :lg="6" :xl="6" v-for="(v, k) in state.homeOne" :key="k">
				<div class="stat-card">
					<div class="stat-label">{{ v.num3 }}</div>
					<div class="stat-value og-num" :class="{ 'is-primary': k === 0 }">{{ v.num1 }}</div>
					<div class="stat-meta">{{ v.num2 }}</div>
					<el-icon class="stat-icon" :size="18"><component :is="v.icon" /></el-icon>
				</div>
			</el-col>
		</el-row>

		<!-- 主图 + 次图：主图占宽，次图窄 -->
		<el-row :gutter="16" class="mb16">
			<el-col :xs="24" :sm="24" :md="16" :lg="16" :xl="16">
				<div class="panel panel-main">
					<div class="panel-head">
						<h2 class="panel-title">会话连接趋势</h2>
						<span class="panel-meta">最近 30 天 · 单位：次</span>
					</div>
					<div class="panel-body" ref="homeLineRef"></div>
				</div>
			</el-col>
			<el-col :xs="24" :sm="24" :md="8" :lg="8" :xl="8">
				<div class="panel panel-side">
					<div class="panel-head">
						<h2 class="panel-title">主机分组分布</h2>
						<span class="panel-meta">按主机数</span>
					</div>
					<div class="panel-body" ref="homePieRef"></div>
				</div>
			</el-col>
		</el-row>

		<!-- 快捷导航（紧凑列表）+ 资源概览 -->
		<el-row :gutter="16">
			<el-col :xs="24" :sm="24" :md="8" :lg="8" :xl="8">
				<div class="panel panel-side">
					<div class="panel-head">
						<h2 class="panel-title">快捷导航</h2>
						<span class="panel-meta">常用入口</span>
					</div>
					<ul class="shortcut-list">
						<li v-for="(v, k) in state.homeThree" :key="k" class="shortcut-row">
							<el-icon class="shortcut-icon" :size="16"><component :is="v.icon" /></el-icon>
							<span class="shortcut-label">{{ v.label }}</span>
							<span v-if="k === 8" class="og-status-dot" aria-hidden="true"></span>
							<span class="shortcut-value og-num">{{ v.value }}</span>
						</li>
					</ul>
				</div>
			</el-col>
			<el-col :xs="24" :sm="24" :md="16" :lg="16" :xl="16">
				<div class="panel panel-main">
					<div class="panel-head">
						<h2 class="panel-title">系统资源概览</h2>
						<span class="panel-meta">TOP 6 主机 · 演示数据</span>
					</div>
					<div class="panel-body" ref="homeBarRef"></div>
				</div>
			</el-col>
		</el-row>
	</div>
</template>

<script setup lang="ts" name="home">
import { reactive, onMounted, ref, watch, nextTick, onActivated, markRaw } from 'vue';
import * as echarts from 'echarts';
import { storeToRefs } from 'pinia';
import { useThemeConfig } from '/@/stores/themeConfig';
import { useTagsViewRoutes } from '/@/stores/tagsViewRoutes';
import { useDashboardApi } from '/@/api/dashboard';
import { ElMessage } from 'element-plus';
import {
  Monitor,
  User,
  Tickets,
  Warning,
  Connection,
  DocumentChecked,
  Key,
  DataAnalysis,
  Setting,
} from '@element-plus/icons-vue';

const dashboardApi = useDashboardApi();

const homeLineRef = ref();
const homePieRef = ref();
const homeBarRef = ref();
const storesTagsViewRoutes = useTagsViewRoutes();
const storesThemeConfig = useThemeConfig();
const { themeConfig } = storeToRefs(storesThemeConfig);
const { isTagsViewCurrenFull } = storeToRefs(storesTagsViewRoutes);

const formatNumber = (num: number): string => {
	if (num >= 10000) return (num / 10000).toFixed(1) + '万';
	return num.toLocaleString();
};

const state = reactive({
	global: {
		homeChartOne: null,
		homeChartTwo: null,
		homeCharThree: null,
		dispose: [null, '', undefined],
	} as any,
	homeOne: [
		{ num1: '0', num2: '', num3: '服务器实例', icon: markRaw(Monitor) },
		{ num1: '0', num2: '', num3: '在线会话', icon: markRaw(User) },
		{ num1: '0', num2: '', num3: '本月会话', icon: markRaw(Tickets) },
		{ num1: '0', num2: '', num3: '危险命令规则', icon: markRaw(Warning) },
	],
	homeThree: [
		{ icon: markRaw(Monitor), label: '服务器管理', value: '0 台' },
		{ icon: markRaw(User), label: '在线用户', value: '0 人' },
		{ icon: markRaw(Tickets), label: '任务模板', value: '0 个' },
		{ icon: markRaw(DocumentChecked), label: '脚本仓库', value: '0 个' },
		{ icon: markRaw(Warning), label: '告警事件', value: '0 条' },
		{ icon: markRaw(Connection), label: '安全审计', value: '0 条' },
		{ icon: markRaw(DataAnalysis), label: '执行记录', value: '0 条' },
		{ icon: markRaw(Key), label: '密钥管理', value: '0 个' },
		{ icon: markRaw(Setting), label: '系统健康', value: '正常' },
	],
	myCharts: [] as EmptyArrayType,
	charts: { theme: '', bgColor: '', color: '#1a2231' },
	sessionTrend: [] as { date: string; count: number }[],
	groupDistribution: [] as { name: string; value: number }[],
});

// 统一的中性阶梯 + 单一强调色
const NEUTRAL_STEPS = ['#2f6feb', '#94a3b8', '#cbd5e1', '#64748b', '#e2e8f0', '#b0bac9', '#dbe2ea', '#8593a6'];

// 加载仪表盘统计数据
const loadDashboardStats = async () => {
	try {
		const res = await dashboardApi.getStats();
		if (res && res.code === 200) {
			const data = res.data;
			state.homeOne[0].num1 = formatNumber(data.instanceCount || 0);
			state.homeOne[1].num1 = formatNumber(data.activeSessionCount || 0);
			state.homeOne[2].num1 = formatNumber(data.monthSessionCount || 0);
			state.homeOne[3].num1 = formatNumber(data.dangerousRuleCount || 0);

			state.homeThree[0].value = formatNumber(data.instanceCount || 0) + ' 台';
			state.homeThree[1].value = formatNumber(data.activeSessionCount || 0) + ' 人';
			state.homeThree[2].value = formatNumber(data.taskTemplateCount || 0) + ' 个';
			state.homeThree[3].value = formatNumber(data.scriptCount || 0) + ' 个';
			state.homeThree[4].value = formatNumber(data.dangerousRuleCount || 0) + ' 条';
			state.homeThree[5].value = formatNumber(data.totalSessionCount || 0) + ' 条';
			state.homeThree[6].value = formatNumber(data.monthSessionCount || 0) + ' 条';
			state.homeThree[7].value = formatNumber(data.keyCount || 0) + ' 个';

			const instanceCount = data.instanceCount || 0;
			const onlineCount = data.onlineInstanceCount || 0;
			state.homeThree[8].value = instanceCount > 0 ? ((onlineCount / instanceCount) * 100).toFixed(1) + '%' : '100%';

			state.sessionTrend = (data.sessionTrend || []).map((item: any) => ({ date: item.date, count: item.count }));
			state.groupDistribution = (data.groupDistribution || []).map((item: any) => ({ name: item.name, value: item.value }));

			nextTick(() => {
				initLineChart();
				initPieChart();
				initBarChart();
			});
		}
	} catch (error) {
		ElMessage.error('加载仪表盘数据失败');
	}
};

const isDark = () => themeConfig.value.isIsDark;

const baseText = () => (isDark() ? '#a3a9b8' : '#556070');
const gridLine = () => (isDark() ? 'rgba(238,240,245,0.08)' : '#eceff4');
const accent = () => (isDark() ? '#5b8ff7' : '#2f6feb');

// 折线图——单系列强调，面积用强调色低透明度，不用跨色相渐变
const initLineChart = () => {
	if (!state.global.dispose.some((b: any) => b === state.global.homeChartOne)) state.global.homeChartOne.dispose();
	state.global.homeChartOne = markRaw(echarts.init(homeLineRef.value, state.charts.theme));
	const dates = state.sessionTrend.length > 0 ? state.sessionTrend.map((i: any) => i.date) : [];
	const values = state.sessionTrend.length > 0 ? state.sessionTrend.map((i: any) => i.count) : [];
	state.global.homeChartOne.setOption({
		backgroundColor: 'transparent',
		grid: { top: 16, right: 16, bottom: 28, left: 48 },
		tooltip: { trigger: 'axis' },
		xAxis: {
			type: 'category',
			data: dates,
			boundaryGap: false,
			axisLine: { lineStyle: { color: gridLine() } },
			axisTick: { show: false },
			axisLabel: { color: baseText(), fontSize: 11, hideOverlap: true },
		},
		yAxis: {
			type: 'value',
			minInterval: 1,
			splitLine: { lineStyle: { color: gridLine(), type: 'dashed' } },
			axisLabel: { color: baseText(), fontSize: 11 },
		},
		series: [
			{
				name: '会话数量',
				type: 'line',
				smooth: true,
				showSymbol: false,
				data: values,
				lineStyle: { color: accent(), width: 2 },
				itemStyle: { color: accent() },
				areaStyle: { color: accent(), opacity: 0.08 },
			},
		],
	});
	state.myCharts.push(state.global.homeChartOne);
};

// 饼图——中性阶梯 + 单项强调，8 色上限且不再高饱和
const initPieChart = () => {
	if (!state.global.dispose.some((b: any) => b === state.global.homeChartTwo)) state.global.homeChartTwo.dispose();
	state.global.homeChartTwo = markRaw(echarts.init(homePieRef.value, state.charts.theme));
	const data = state.groupDistribution.length > 0
		? state.groupDistribution.map((i: any) => ({ name: i.name, value: i.value }))
		: [{ name: '默认分组', value: 0 }];
	state.global.homeChartTwo.setOption({
		backgroundColor: 'transparent',
		tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 台' },
		legend: {
			orient: 'vertical',
			right: 0,
			top: 'middle',
			itemWidth: 8,
			itemHeight: 8,
			icon: 'circle',
			textStyle: { color: baseText(), fontSize: 12 },
		},
		series: [
			{
				type: 'pie',
				radius: ['52%', '76%'],
				center: ['34%', '50%'],
				itemStyle: { borderColor: isDark() ? '#141820' : '#ffffff', borderWidth: 2 },
				label: { show: false },
				labelLine: { show: false },
				data: data.map((d: any, i: number) => ({ ...d, itemStyle: { color: NEUTRAL_STEPS[i % NEUTRAL_STEPS.length] } })),
			},
		],
	});
	state.myCharts.push(state.global.homeChartTwo);
};

// 柱状图——一个强调系列，其余为中性阶梯；去跨色相渐变，用合理主机名
const initBarChart = () => {
	if (!state.global.dispose.some((b: any) => b === state.global.homeCharThree)) state.global.homeCharThree.dispose();
	state.global.homeCharThree = markRaw(echarts.init(homeBarRef.value, state.charts.theme));
	state.global.homeCharThree.setOption({
		backgroundColor: 'transparent',
		tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
		legend: {
			data: ['CPU 核数', '内存 (GB)'],
			right: 0,
			textStyle: { color: baseText() },
		},
		grid: { top: 24, right: 16, bottom: 28, left: 48 },
		xAxis: {
			type: 'category',
			data: ['web-01', 'web-02', 'db-01', 'db-02', 'cache-01', 'gw-01'],
			axisTick: { show: false },
			axisLine: { lineStyle: { color: gridLine() } },
			axisLabel: { color: baseText(), fontSize: 11 },
		},
		yAxis: {
			type: 'value',
			splitLine: { lineStyle: { color: gridLine(), type: 'dashed' } },
			axisLabel: { color: baseText(), fontSize: 11 },
		},
		series: [
			{
				name: 'CPU 核数',
				type: 'bar',
				barWidth: 16,
				itemStyle: { color: accent(), borderRadius: [4, 4, 0, 0] },
				data: [8, 8, 16, 32, 8, 16],
			},
			{
				name: '内存 (GB)',
				type: 'bar',
				barWidth: 16,
				itemStyle: { color: isDark() ? '#8593a6' : '#cbd5e1', borderRadius: [4, 4, 0, 0] },
				data: [16, 16, 32, 64, 16, 32],
			},
		],
	});
	state.myCharts.push(state.global.homeCharThree);
};

const initEchartsResizeFun = () => {
	nextTick(() => {
		for (const chart of state.myCharts) chart?.resize();
	});
};
const initEchartsResize = () => window.addEventListener('resize', initEchartsResizeFun);

onMounted(() => {
	initEchartsResize();
	loadDashboardStats();
});
onActivated(() => initEchartsResizeFun());
watch(() => isTagsViewCurrenFull.value, initEchartsResizeFun);
watch(
	() => themeConfig.value.isIsDark,
	() => {
		nextTick(() => {
			state.charts.theme = isDark() ? 'dark' : '';
			initLineChart();
			initPieChart();
			initBarChart();
		});
	},
	{ deep: true }
);
</script>

<style scoped lang="scss">
.home-container {
	overflow: hidden;
}

/* 统计卡：标签 / 大数字 / 元信息，图标退为次要色 */
.stat-card {
	position: relative;
	height: 112px;
	padding: var(--og-space-5);
	background: var(--og-ink-025);
	border: 1px solid var(--og-hairline);
	border-radius: var(--og-radius-card);
	transition: border-color var(--og-duration-fast) var(--og-ease);
	&:hover {
		border-color: var(--og-hairline-strong);
	}
}
.stat-label {
	font-size: 13px;
	line-height: 1.6;
	color: var(--og-text-secondary);
}
.stat-value {
	margin-top: var(--og-space-2);
	font-size: 30px;
	line-height: 1;
	font-weight: 500;
	color: var(--og-text-primary);
	&.is-primary {
		color: var(--og-accent);
	}
}
.stat-meta {
	min-height: 18px;
	margin-top: var(--og-space-1);
	font-size: 12px;
	color: var(--og-text-muted);
}
.stat-icon {
	position: absolute;
	top: var(--og-space-5);
	right: var(--og-space-5);
	color: var(--og-text-muted);
}

/* 面板 */
.panel {
	background: var(--og-ink-025);
	border: 1px solid var(--og-hairline);
	border-radius: var(--og-radius-card);
	overflow: hidden;
	display: flex;
	flex-direction: column;
}
.panel-head {
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: var(--og-space-4);
	padding: var(--og-space-5) var(--og-space-5) 0;
}
.panel-title {
	margin: 0;
	font-size: 14px;
	font-weight: 500;
	line-height: 1.5;
	color: var(--og-text-primary);
}
.panel-meta {
	font-family: var(--og-font-mono);
	font-size: 11px;
	color: var(--og-text-muted);
	white-space: nowrap;
}
.panel-body {
	width: 100%;
	height: 320px;
	padding: var(--og-space-2) var(--og-space-4) var(--og-space-4);
}
.panel-side .panel-body {
	height: 320px;
}

/* 快捷导航：等高等距列表，图标 / 标签 / 数值三列对齐 */
.shortcut-list {
	list-style: none;
	margin: var(--og-space-2) 0 0;
	padding: var(--og-space-2) var(--og-space-5) var(--og-space-5);
}
.shortcut-row {
	display: flex;
	align-items: center;
	height: 30px;
	gap: var(--og-space-2);
	border-bottom: 1px solid var(--og-hairline);
	&:last-child {
		border-bottom: none;
	}
}
.shortcut-icon {
	width: 18px;
	color: var(--og-text-muted);
	flex: none;
}
.shortcut-label {
	flex: 1;
	font-size: 13px;
	color: var(--og-text-secondary);
}
.shortcut-value {
	font-size: 13px;
	font-weight: 500;
	color: var(--og-text-primary);
}
.og-status-dot {
	display: inline-block;
	width: 7px;
	height: 7px;
	border-radius: 50%;
	background: var(--og-positive);
	flex: none;
}
</style>
