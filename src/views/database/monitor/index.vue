<template>
    <div class="layout-padding">
        <div class="layout-padding-view layout-padding-auto">
            <el-card shadow="hover">
                <div class="app-search mb15">
                    <el-select v-model="state.instanceId" size="default" placeholder="请选择数据库实例" style="max-width: 280px" filterable clearable @change="onInstanceChange">
                        <el-option v-for="item in options" :key="item.id" :label="`${item.name}（${item.type}）`" :value="item.id" />
                    </el-select>
                    <el-button size="default" plain type="primary" class="ml10" @click="loadAll()">
                        <el-icon><ele-Refresh /></el-icon>刷新
                    </el-button>
                    <span class="form-tip ml10">采集间隔由 DB_MONITOR_INTERVAL 控制（默认 60 秒）</span>
                </div>

                <div v-if="state.instanceId" class="mb15">
                    <el-descriptions :column="4" border size="small">
                        <el-descriptions-item label="连接数">{{ current?.connections ?? '—' }}</el-descriptions-item>
                        <el-descriptions-item label="QPS">{{ formatNum(current?.qps) }}</el-descriptions-item>
                        <el-descriptions-item label="慢查询累计">{{ formatNum(current?.slowQueries) }}</el-descriptions-item>
                        <el-descriptions-item label="角色 / 主从延迟">{{ current?.role || '—' }} / {{ current?.replDelaySec === -1 ? '—' : current?.replDelaySec + 's' }}</el-descriptions-item>
                    </el-descriptions>
                    <el-alert v-if="current?.status === 'error'" type="error" :closable="false" class="mt10" :title="`采集失败：${current?.errorMessage}`" />
                </div>

                <el-row :gutter="15">
                    <el-col :xs="24" :md="12">
                        <div ref="perfRef" class="chart-box"></div>
                    </el-col>
                    <el-col :xs="24" :md="12">
                        <div ref="replRef" class="chart-box"></div>
                    </el-col>
                </el-row>
            </el-card>
        </div>
    </div>
</template>

<script setup lang="ts" name="databaseMonitorIndex">
import { computed, markRaw, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import * as echarts from 'echarts';
import { useDatabaseApi } from '/@/api/database';
import { RowDbMetricType } from '/@/types/views';

const databaseApi = useDatabaseApi();
const options = ref<any[]>([]);
const perfRef = ref();
const replRef = ref();
let perfChart: any = null;
let replChart: any = null;

const state = reactive({
    instanceId: 0 as number,
    history: [] as RowDbMetricType[],
    currentList: [] as RowDbMetricType[],
});

const current = computed(() => state.currentList.find((item) => item.instanceId === state.instanceId));
const formatNum = (value?: number) => value === undefined || value === null ? '—' : Number(value).toFixed(2);

const loadOptions = async () => {
    try {
        const res = await databaseApi.getInstanceOptions();
        if (res && res.code == 200) options.value = res.data || [];
    } catch (error) { /* 降级为空 */ }
};

const loadCurrent = async () => {
    const res = await databaseApi.getDbMonitorCurrent({});
    if (res && res.code == 200) state.currentList = res.data || [];
};

const loadHistory = async () => {
    if (!state.instanceId) {
        state.history = [];
        renderCharts();
        return;
    }
    const res = await databaseApi.getDbMonitorHistory({ instanceId: state.instanceId, limit: 200 });
    if (res && res.code == 200) {
        state.history = res.data || [];
        renderCharts();
    }
};

const loadAll = async () => {
    await Promise.all([loadCurrent(), loadHistory()]);
};

const onInstanceChange = () => {
    loadHistory();
};

const renderCharts = () => {
    nextTick(() => {
        if (!perfRef.value || !replRef.value) return;
        if (perfChart) perfChart.dispose();
        if (replChart) replChart.dispose();
        perfChart = markRaw(echarts.init(perfRef.value));
        replChart = markRaw(echarts.init(replRef.value));

        const rows = state.history;
        const times = rows.map((r) => new Date(r.createdAt).getTime());
        perfChart.setOption({
            title: { text: '连接数 / QPS 趋势', left: 'center', textStyle: { fontSize: 14 } },
            tooltip: { trigger: 'axis' },
            legend: { bottom: 0, data: ['连接数', 'QPS'] },
            grid: { left: 50, right: 30, top: 40, bottom: 40 },
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            series: [
                { name: '连接数', type: 'line', smooth: true, showSymbol: false, data: rows.map((r, i) => [times[i], r.connections]) },
                { name: 'QPS', type: 'line', smooth: true, showSymbol: false, data: rows.map((r, i) => [times[i], r.qps]) },
            ],
        });
        replChart.setOption({
            title: { text: '慢查询累计 / 主从延迟', left: 'center', textStyle: { fontSize: 14 } },
            tooltip: { trigger: 'axis' },
            legend: { bottom: 0, data: ['慢查询累计', '主从延迟(s)'] },
            grid: { left: 50, right: 30, top: 40, bottom: 40 },
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            series: [
                { name: '慢查询累计', type: 'line', smooth: true, showSymbol: false, data: rows.map((r, i) => [times[i], r.slowQueries]) },
                { name: '主从延迟(s)', type: 'line', smooth: true, showSymbol: false, data: rows.map((r, i) => [times[i], r.replDelaySec < 0 ? null : r.replDelaySec]) },
            ],
        });
    });
};

const onResize = () => {
    perfChart?.resize();
    replChart?.resize();
};

onMounted(async () => {
    await loadOptions();
    if (options.value.length > 0) {
        state.instanceId = options.value[0].id;
    }
    await loadAll();
    window.addEventListener('resize', onResize);
});

onBeforeUnmount(() => {
    window.removeEventListener('resize', onResize);
    perfChart?.dispose();
    replChart?.dispose();
});
</script>

<style scoped lang="scss">
.layout-padding-view { overflow-y: auto; }
:deep(.el-card) { height: 100%; display: flex; flex-direction: column; }
:deep(.el-card__body) { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.chart-box { height: 340px; }
.form-tip { font-size: 12px; color: var(--el-text-color-secondary); }
</style>
