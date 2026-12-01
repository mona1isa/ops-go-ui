<template>
	<div class="layout-navbars-breadcrumb-user-news">
		<div class="head-box">
			<div class="head-box-title">站内告警提醒</div>
			<div class="head-box-btn" v-if="state.newsList.length > 0" @click="onGoToEventPage">查看全部</div>
		</div>
		<div class="content-box">
			<template v-if="state.newsList.length > 0">
				<div class="content-box-item" v-for="v in state.newsList" :key="v.id" @click="onEventClick(v)">
					<div class="content-box-label">
						<el-tag :type="severityTag(v.severity)" size="small">{{ severityName(v.severity) }}</el-tag>
						<span class="content-box-title">{{ v.ruleName }}</span>
						<el-tag :type="v.status === 2 ? 'danger' : 'warning'" size="small" effect="plain">{{ v.status === 2 ? '告警中' : '待确认' }}</el-tag>
					</div>
					<div class="content-box-msg">{{ v.summary }}</div>
					<div class="content-box-time">{{ formatTime(v.firedAt || v.createdAt) }}</div>
				</div>
			</template>
			<el-empty description="暂无未闭环告警" v-else :image-size="60"></el-empty>
		</div>
		<div class="foot-box" @click="onGoToEventPage">前往告警事件中心</div>
	</div>
</template>

<script setup lang="ts" name="layoutBreadcrumbUserNews">
import { onMounted, onUnmounted, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { useMonitorApi } from '/@/api/monitor';
import { RowMonitorEventType } from '/@/types/views';
import { dayjs } from 'element-plus';
import mittBus from '/@/utils/mitt';

const router = useRouter();
const monitorApi = useMonitorApi();

const state = reactive({
	newsList: [] as RowMonitorEventType[],
	loading: false,
});

const severityName = (severity: number) => ({ 1: '紧急', 2: '警告', 3: '提醒' }[severity] || '未知');
const severityTag = (severity: number) => ({ 1: 'danger', 2: 'warning', 3: 'info' }[severity] || 'info');
const formatTime = (value: string | null) => (value ? dayjs(value).format('MM-DD HH:mm') : '—');

// 拉取未闭环（待确认 / 告警中）事件，作为站内告警提醒
const loadAlerts = async () => {
	state.loading = true;
	try {
		const res = await monitorApi.getEventPage({ pageNum: 1, pageSize: 10, status: 2 });
		if (res && res.code == 200) {
			const pending = await monitorApi.getEventPage({ pageNum: 1, pageSize: 10, status: 1 });
			const list = [...(res.data || []), ...((pending && pending.code == 200 && pending.data) || [])];
			state.newsList = list.sort((a, b) => {
				const ta = a.firedAt || a.createdAt || '';
				const tb = b.firedAt || b.createdAt || '';
				return tb.localeCompare(ta);
			}).slice(0, 10);
		}
	} finally {
		state.loading = false;
	}
};

// 点击单条告警，跳转到事件中心并带上 ruleId 便于定位
const onEventClick = (row: RowMonitorEventType) => {
	router.push({ path: '/monitor/event', query: { ruleId: String(row.ruleId) } });
};

// 查看全部
const onGoToEventPage = () => {
	router.push('/monitor/event');
};

onMounted(() => {
	loadAlerts();
	mittBus.on('refreshUserNews', loadAlerts);
});
onUnmounted(() => {
	mittBus.off('refreshUserNews', loadAlerts);
});
</script>

<style scoped lang="scss">
.layout-navbars-breadcrumb-user-news {
	.head-box {
		display: flex;
		border-bottom: 1px solid var(--el-border-color-lighter);
		box-sizing: border-box;
		color: var(--el-text-color-primary);
		justify-content: space-between;
		height: 35px;
		align-items: center;
		.head-box-btn {
			color: var(--el-color-primary);
			font-size: 13px;
			cursor: pointer;
			opacity: 0.8;
			&:hover {
				opacity: 1;
			}
		}
	}
	.content-box {
		font-size: 13px;
		max-height: 320px;
		overflow-y: auto;
		.content-box-item {
			padding: 10px 0;
			cursor: pointer;
			border-bottom: 1px solid var(--el-border-color-lighter);
			&:hover {
				background: var(--el-fill-color-light);
			}
			&:last-of-type {
				border-bottom: none;
			}
			.content-box-label {
				display: flex;
				align-items: center;
				gap: 6px;
			}
			.content-box-title {
				flex: 1;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
				font-weight: 500;
			}
			.content-box-msg {
				color: var(--el-text-color-secondary);
				margin-top: 5px;
				margin-bottom: 5px;
				line-height: 18px;
				display: -webkit-box;
				-webkit-line-clamp: 2;
				-webkit-box-orient: vertical;
				overflow: hidden;
			}
			.content-box-time {
				color: var(--el-text-color-secondary);
				font-size: 12px;
			}
		}
	}
	.foot-box {
		height: 35px;
		color: var(--el-color-primary);
		font-size: 13px;
		cursor: pointer;
		opacity: 0.8;
		display: flex;
		align-items: center;
		justify-content: center;
		border-top: 1px solid var(--el-border-color-lighter);
		&:hover {
			opacity: 1;
		}
	}
	:deep(.el-empty__description p) {
		font-size: 13px;
	}
}
</style>
