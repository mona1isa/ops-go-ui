<template>
	<div class="ticket-detail-drawer">
		<el-drawer v-model="state.visible" :title="drawerTitle" size="720px" :close-on-click-modal="false" @closed="onClosed">
			<div v-loading="state.loading" class="ticket-detail-body">
				<template v-if="detail">
					<div class="detail-head">
						<div class="detail-title-line">
							<span class="ticket-no og-num">{{ detail.ticketNo }}</span>
							<el-tag :type="statusTag(detail.status)" size="small">{{ statusLabel(detail.status) }}</el-tag>
							<el-tag :type="priorityTag(detail.priority)" size="small" effect="plain">优先级 {{ priorityLabel(detail.priority) }}</el-tag>
							<el-tag v-if="detail.overdue" type="danger" size="small">已超时</el-tag>
							<el-tag v-else-if="detail.overdueCompleted" type="warning" size="small">超时完成</el-tag>
						</div>
						<h3 class="detail-title">{{ detail.title }}</h3>
						<div class="detail-meta">
							<span>申请人：{{ detail.applicantName || '—' }}</span>
							<span>当前节点：{{ detail.currentNodeName || '—' }}</span>
							<span>SLA：{{ detail.slaHours > 0 ? detail.slaHours + ' 小时' : '不限' }}</span>
							<span>截止：{{ formatTime(detail.dueAt) }}</span>
							<span>已用时：{{ elapsedText }}</span>
						</div>
					</div>

					<el-tabs v-model="state.activeTab">
						<el-tab-pane label="基本信息" name="basic">
							<el-descriptions :column="2" border size="small" class="mb15">
								<el-descriptions-item label="工单类型">{{ detail.typeName || '—' }}</el-descriptions-item>
								<el-descriptions-item label="审批流程">{{ detail.flowName || '—' }}</el-descriptions-item>
								<el-descriptions-item label="申请人">{{ detail.applicantName || '—' }}</el-descriptions-item>
								<el-descriptions-item label="审批轮次">第 {{ detail.round || 0 }} 轮</el-descriptions-item>
								<el-descriptions-item label="提交时间">{{ formatTime(detail.submittedAt) }}</el-descriptions-item>
								<el-descriptions-item label="通过时间">{{ formatTime(detail.approvedAt) }}</el-descriptions-item>
								<el-descriptions-item label="开始执行">{{ formatTime(detail.execStartedAt) }}</el-descriptions-item>
								<el-descriptions-item label="完成时间">{{ formatTime(detail.completedAt) }}</el-descriptions-item>
								<el-descriptions-item label="关闭时间">{{ formatTime(detail.closedAt) }}</el-descriptions-item>
								<el-descriptions-item label="取消时间">{{ formatTime(detail.cancelledAt) }}</el-descriptions-item>
								<el-descriptions-item label="需执行">{{ detail.needExecute === '1' ? '是' : '否' }}</el-descriptions-item>
								<el-descriptions-item label="允许自审">{{ detail.allowSelfApprove === '1' ? '是' : '否' }}</el-descriptions-item>
								<el-descriptions-item label="关联对象" :span="2">
									{{ detail.bizType ? `${detail.bizType}${detail.bizId ? ' #' + detail.bizId : ''}` : '—' }}
								</el-descriptions-item>
							</el-descriptions>
							<div class="section">
								<div class="section-title">申请内容</div>
								<div class="content-text">{{ detail.content || '—' }}</div>
							</div>
							<div class="section">
								<div class="section-title">扩展信息</div>
								<el-tag v-if="!extraInfo.valid" type="warning" size="small" class="mb10">JSON 格式异常，按原文展示</el-tag>
								<pre class="json-pre">{{ extraInfo.pretty }}</pre>
							</div>
							<div class="section" v-if="detail.remark">
								<div class="section-title">备注</div>
								<div class="content-text">{{ detail.remark }}</div>
							</div>
							<div class="section" v-if="detail.result">
								<div class="section-title">处理结果</div>
								<div class="content-text">{{ detail.result }}</div>
							</div>
						</el-tab-pane>

						<el-tab-pane label="审批进度" name="progress">
							<div v-if="nodeRounds.length === 0" class="muted">尚未提交审批，暂无审批节点</div>
							<div v-for="group in nodeRounds" :key="group.round" class="round-block">
								<div class="round-head">
									<span class="round-title">第 {{ group.round }} 轮</span>
									<el-tag v-if="group.round === detail.round" size="small" type="primary" effect="plain">当前轮次</el-tag>
								</div>
								<el-steps direction="vertical" :active="activeStep(group.nodes)" class="round-steps">
									<el-step
										v-for="node in group.nodes"
										:key="node.id"
										:status="stepStatus(node.status)"
										:title="`${node.seq}. ${node.name}`"
									>
										<template #description>
											<div class="node-desc" :class="{ 'is-current': node.status === 'active' }">
												<div class="node-line">
													<el-tag size="small" :type="nodeStatusTag(node.status)">{{ nodeStatusLabel(node.status) }}</el-tag>
													<span class="node-text">
														{{ approverTypeLabel(node.approverType) }}：{{ (node.approverNames || []).join('、') || '—' }}
													</span>
												</div>
												<div class="node-line" v-if="node.approverName">
													<span class="node-text">
														处理人：{{ node.approverName }}<span v-if="node.actedAt"> · {{ formatTime(node.actedAt) }}</span>
													</span>
												</div>
												<div class="node-comment" v-if="node.comment">意见：{{ node.comment }}</div>
											</div>
										</template>
									</el-step>
								</el-steps>
							</div>
						</el-tab-pane>

						<el-tab-pane label="时间线" name="timeline">
							<el-timeline>
								<el-timeline-item
									v-for="(item, index) in detail.timeline || []"
									:key="index"
									:timestamp="formatTime(item.createdAt)"
									placement="top"
									:type="timelineType(item)"
								>
									<template v-if="item.kind === 'record'">
										<div class="tl-line">
											<el-tag size="small" :type="actionTag(item.action)">{{ actionLabel(item.action) }}</el-tag>
											<span class="tl-operator">{{ item.operatorName || '系统' }}</span>
											<span v-if="item.fromStatus || item.toStatus" class="tl-transition">
												{{ item.fromStatus ? statusLabel(item.fromStatus) : '' }} → {{ item.toStatus ? statusLabel(item.toStatus) : '' }}
											</span>
										</div>
										<div class="tl-sub" v-if="item.nodeName">节点：{{ item.nodeName }}</div>
										<div class="tl-comment" v-if="item.comment">{{ item.comment }}</div>
									</template>
									<template v-else>
										<div class="tl-line">
											<span class="tl-operator">{{ item.userName || '—' }}</span>
											<span class="tl-sub">评论</span>
											<el-button
												v-if="canDeleteComment(item)"
												size="small"
												text
												type="danger"
												v-auths="['ticket:comment:delete']"
												@click="onDeleteComment(item)"
											>
												删除
											</el-button>
										</div>
										<div class="tl-comment">{{ item.content }}</div>
									</template>
								</el-timeline-item>
							</el-timeline>
							<div v-if="!detail.timeline || detail.timeline.length === 0" class="muted">暂无时间线记录</div>
							<div v-if="detail.timelineTruncated" class="muted">时间线仅展示最近 500 条记录</div>
						</el-tab-pane>
					</el-tabs>

					<div class="comment-box" v-if="canComment">
						<div class="section-title">发表评论</div>
						<el-input
							v-model="commentText"
							type="textarea"
							:rows="3"
							maxlength="2000"
							show-word-limit
							placeholder="补充说明或处理进展"
						/>
						<div class="comment-actions">
							<el-button type="primary" size="small" :loading="commentLoading" v-auths="['ticket:comment']" @click="onAddComment">
								发表评论
							</el-button>
						</div>
					</div>
				</template>
				<el-empty v-else-if="!state.loading" description="暂无工单详情" :image-size="72" />
			</div>

			<template #footer>
				<div v-if="detail && hasFooterActions" class="detail-actions">
					<el-button v-if="actions.canEdit && showEdit" v-auths="['ticket:edit']" @click="onEdit">编辑</el-button>
					<el-button v-if="actions.canDelete" type="danger" plain v-auths="['ticket:delete']" @click="onDelete">删除</el-button>
					<el-button v-if="detail.status === 'rejected' && showEdit" v-auths="['ticket:add']" @click="onNewSame">新建同类工单</el-button>
					<el-button v-if="actions.canSubmit" type="primary" v-auths="['ticket:submit']" @click="onSubmit">提交审批</el-button>
					<el-button v-if="actions.canWithdraw" v-auths="['ticket:withdraw']" @click="onWithdraw">撤回</el-button>
					<el-button v-if="actions.canCancel" type="danger" plain v-auths="['ticket:cancel']" @click="onCancel">取消</el-button>
					<el-button v-if="actions.canApprove" type="success" v-auths="['ticket:approve']" @click="onOpenApprove('approve')">同意</el-button>
					<el-button v-if="actions.canReject" type="danger" v-auths="['ticket:reject']" @click="onOpenApprove('reject')">驳回</el-button>
					<el-button v-if="actions.canStartExecute" type="primary" v-auths="['ticket:execute']" @click="onStartExecute">开始执行</el-button>
					<el-button v-if="actions.canComplete" type="success" v-auths="['ticket:complete']" @click="onComplete">完成</el-button>
					<el-button v-if="actions.canClose" v-auths="['ticket:close']" @click="onClose">关闭</el-button>
				</div>
			</template>
		</el-drawer>

		<ApproveDialog ref="approveDialogRef" @done="onApproveDone" />
	</div>
</template>

<script setup lang="ts" name="ticketDetailDrawer">
import { computed, reactive, ref } from 'vue';
import { ElMessage, dayjs } from 'element-plus';
import { useTicketApi } from '/@/api/ticket';
import { useUserInfo } from '/@/stores/userInfo';
import type { TicketActionsType, TicketDetailType, TicketTimelineItemType } from '/@/types/views';
import {
	actionLabel,
	actionTag,
	approverTypeLabel,
	formatTime,
	nodeStatusLabel,
	nodeStatusTag,
	parseJsonText,
	priorityLabel,
	priorityTag,
	statusLabel,
	statusTag,
} from '/@/views/ticket/components/dict';
import {
	confirmTicketAction,
	getErrorStatus,
	hasTicketPerm,
	handleTicketActionError,
	useTicketActions,
} from '/@/views/ticket/components/ticketActions';
import ApproveDialog from '/@/views/ticket/components/approveDialog.vue';

const props = withDefaults(defineProps<{ showEdit?: boolean }>(), { showEdit: true });
const emit = defineEmits(['refresh', 'edit', 'new-same']);

const ticketApi = useTicketApi();
const storesUserInfo = useUserInfo();
const approveDialogRef = ref();

const state = reactive({
	visible: false,
	loading: false,
	ticketId: 0,
	activeTab: 'basic',
});
const detail = ref<TicketDetailType | null>(null);
const commentText = ref('');
const commentLoading = ref(false);

const emptyActions: TicketActionsType = {
	canEdit: false,
	canDelete: false,
	canSubmit: false,
	canWithdraw: false,
	canCancel: false,
	canApprove: false,
	canReject: false,
	canStartExecute: false,
	canComplete: false,
	canClose: false,
	canComment: false,
	canDeleteComment: false,
};

const actions = computed<TicketActionsType>(() => detail.value?.actions || emptyActions);
const drawerTitle = computed(() => (detail.value?.ticketNo ? `工单详情 ${detail.value.ticketNo}` : '工单详情'));
const currentUserId = computed(() => storesUserInfo.userInfos.id);
const extraInfo = computed(() => parseJsonText(detail.value?.extra));
const canComment = computed(() => !!detail.value?.actions?.canComment && hasTicketPerm('ticket:comment'));

const hasFooterActions = computed(() => {
	const a = actions.value;
	if (detail.value?.status === 'rejected' && props.showEdit) return true;
	return (
		(props.showEdit && a.canEdit) ||
		a.canDelete ||
		a.canSubmit ||
		a.canWithdraw ||
		a.canCancel ||
		a.canApprove ||
		a.canReject ||
		a.canStartExecute ||
		a.canComplete ||
		a.canClose
	);
});

const elapsedText = computed(() => {
	const d = detail.value;
	if (!d?.submittedAt) return '—';
	const start = dayjs(d.submittedAt);
	if (!start.isValid()) return '—';
	const end = d.completedAt ? dayjs(d.completedAt) : dayjs();
	const minutes = Math.max(0, end.diff(start, 'minute'));
	if (minutes < 60) return `${Math.max(1, minutes)} 分钟`;
	const hours = minutes / 60;
	return hours >= 24 ? `${(hours / 24).toFixed(1)} 天` : `${hours.toFixed(1)} 小时`;
});

const nodeRounds = computed(() => {
	const map = new Map<number, any[]>();
	(detail.value?.nodes || []).forEach((node) => {
		if (!map.has(node.round)) map.set(node.round, []);
		map.get(node.round)!.push(node);
	});
	return Array.from(map.entries())
		.sort((a, b) => a[0] - b[0])
		.map(([round, nodes]) => ({ round, nodes: [...nodes].sort((a, b) => a.seq - b.seq) }));
});

const activeStep = (nodes: any[]) => {
	const activeIndex = nodes.findIndex((node) => node.status === 'active');
	if (activeIndex >= 0) return activeIndex;
	const rejectedIndex = nodes.findIndex((node) => node.status === 'rejected');
	if (rejectedIndex >= 0) return rejectedIndex;
	return nodes.filter((node) => node.status === 'approved').length;
};

const stepStatus = (status: string): any => {
	if (status === 'approved') return 'success';
	if (status === 'rejected') return 'error';
	if (status === 'active') return 'process';
	return 'wait';
};

const timelineType = (item: TicketTimelineItemType): any => {
	return item.kind === 'record' ? actionTag(item.action) : 'info';
};

const loadDetail = async () => {
	if (!state.ticketId) return;
	state.loading = true;
	try {
		const res = await ticketApi.getTicketDetail({ id: state.ticketId });
		if (res && res.code === 200) detail.value = res.data || null;
	} catch (error) {
		if (getErrorStatus(error) === 403) state.visible = false;
	} finally {
		state.loading = false;
	}
};

const refreshAfterAction = () => {
	loadDetail();
	emit('refresh');
};

const ticketActions = useTicketActions(refreshAfterAction);

const openDrawer = (id: number) => {
	state.ticketId = id;
	state.visible = true;
	state.activeTab = 'basic';
	detail.value = null;
	commentText.value = '';
	loadDetail();
};

const refresh = () => {
	if (state.visible) loadDetail();
};

const closeById = (id: number) => {
	if (state.visible && state.ticketId === id) state.visible = false;
};

const onClosed = () => {
	detail.value = null;
	state.ticketId = 0;
	commentText.value = '';
	emit('refresh');
};

const onEdit = () => {
	if (detail.value) emit('edit', detail.value);
};

const onNewSame = () => {
	if (detail.value) emit('new-same', { typeId: detail.value.typeId, title: detail.value.title });
};

const onDelete = async () => {
	if (!detail.value) return;
	if (!(await confirmTicketAction(`此操作将删除工单「${detail.value.title}」，删除后不可恢复，是否继续？`, '删除工单'))) return;
	try {
		const res = await ticketApi.deleteTicket({ id: state.ticketId });
		if (res && res.code === 200) {
			ElMessage.success('删除成功');
			state.visible = false;
			emit('refresh');
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleTicketActionError(error, refreshAfterAction);
	}
};

const onSubmit = async () => {
	if (!(await confirmTicketAction('提交后进入审批流程，工单内容将不可修改，是否继续？', '提交审批'))) return;
	await ticketActions.submit({ id: state.ticketId });
};

const onWithdraw = () => ticketActions.withdraw({ id: state.ticketId });
const onCancel = () => ticketActions.cancel({ id: state.ticketId });
const onStartExecute = () => ticketActions.startExecute({ id: state.ticketId });
const onComplete = () => ticketActions.complete({ id: state.ticketId });
const onClose = () => ticketActions.close({ id: state.ticketId });

const onOpenApprove = (mode: 'approve' | 'reject') => {
	if (detail.value) approveDialogRef.value.openDialog(mode, detail.value);
};

const onApproveDone = () => {
	refreshAfterAction();
};

const onAddComment = async () => {
	const content = commentText.value.trim();
	if (!content) {
		ElMessage.warning('请输入评论内容');
		return;
	}
	commentLoading.value = true;
	try {
		const res = await ticketApi.addComment({ ticketId: state.ticketId, content });
		if (res && res.code === 200) {
			ElMessage.success('评论已发表');
			commentText.value = '';
			await loadDetail();
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleTicketActionError(error, refreshAfterAction);
	} finally {
		commentLoading.value = false;
	}
};

const canDeleteComment = (item: TicketTimelineItemType) => {
	if (!item.id) return false;
	return actions.value.canDeleteComment || (!!item.userId && item.userId === currentUserId.value);
};

const onDeleteComment = async (item: TicketTimelineItemType) => {
	if (!item.id) return;
	if (!(await confirmTicketAction('确定删除这条评论吗？', '删除评论'))) return;
	try {
		const res = await ticketApi.deleteComment({ id: item.id });
		if (res && res.code === 200) {
			ElMessage.success('评论已删除');
			await loadDetail();
		} else if (res && res.msg) {
			ElMessage.error(res.msg);
		}
	} catch (error) {
		handleTicketActionError(error, refreshAfterAction);
	}
};

defineExpose({ openDrawer, refresh, closeById });
</script>

<style scoped lang="scss">
.ticket-detail-body {
	min-height: 240px;
}

.detail-head {
	padding-bottom: 12px;
	border-bottom: 1px solid var(--og-hairline, var(--el-border-color-lighter));
	margin-bottom: 12px;
}

.detail-title-line {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
}

.ticket-no {
	font-size: 13px;
	color: var(--el-text-color-secondary);
}

.detail-title {
	margin: 10px 0;
	font-size: 18px;
	line-height: 1.5;
	font-weight: 600;
	color: var(--el-text-color-primary);
	word-break: break-word;
}

.detail-meta {
	display: flex;
	flex-wrap: wrap;
	gap: 8px 20px;
	font-size: 13px;
	line-height: 1.6;
	color: var(--el-text-color-secondary);
}

.section {
	margin-top: 16px;
}

.section-title {
	font-size: 13px;
	font-weight: 600;
	color: var(--el-text-color-primary);
	margin-bottom: 8px;
}

.content-text {
	font-size: 13px;
	line-height: 1.7;
	color: var(--el-text-color-regular);
	white-space: pre-wrap;
	word-break: break-word;
	background: var(--el-fill-color-lighter);
	border-radius: 6px;
	padding: 10px 12px;
}

.json-pre {
	margin: 0;
	padding: 10px 12px;
	font-family: var(--og-font-mono, Consolas, monospace);
	font-size: 12px;
	line-height: 1.6;
	white-space: pre-wrap;
	word-break: break-word;
	background: var(--el-fill-color-lighter);
	border-radius: 6px;
	max-height: 260px;
	overflow: auto;
}

.muted {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.round-block {
	margin-bottom: 16px;
}

.round-head {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 8px;
}

.round-title {
	font-size: 13px;
	font-weight: 600;
}

.round-steps {
	padding-left: 4px;
}

.node-desc {
	padding: 0 0 8px;
}

.node-desc.is-current {
	background: var(--og-accent-soft, var(--el-color-primary-light-9));
	border-radius: 6px;
	padding: 6px 8px;
}

.node-line {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
	line-height: 1.6;
}

.node-text {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.node-comment {
	margin-top: 4px;
	font-size: 12px;
	line-height: 1.6;
	color: var(--el-text-color-regular);
	white-space: pre-wrap;
	word-break: break-word;
}

.tl-line {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
}

.tl-operator {
	font-size: 13px;
	font-weight: 500;
	color: var(--el-text-color-primary);
}

.tl-transition,
.tl-sub {
	font-size: 12px;
	color: var(--el-text-color-secondary);
}

.tl-comment {
	margin-top: 4px;
	font-size: 13px;
	line-height: 1.6;
	color: var(--el-text-color-regular);
	white-space: pre-wrap;
	word-break: break-word;
}

.comment-box {
	margin-top: 16px;
	padding-top: 12px;
	border-top: 1px solid var(--og-hairline, var(--el-border-color-lighter));
}

.comment-actions {
	display: flex;
	justify-content: flex-end;
	margin-top: 8px;
}

.detail-actions {
	display: flex;
	flex-wrap: wrap;
	justify-content: flex-end;
	gap: 8px;
}
</style>
