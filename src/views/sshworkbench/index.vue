<template>
	<div class="ssh-workbench">
		<!-- 左侧：当前用户有权限的主机分组 -->
		<div class="wb-side">
			<div class="wb-panel-title">
				<span>主机分组</span>
				<el-button link type="primary" size="small" title="刷新" @click="loadGroupTree">
					<el-icon><ele-Refresh /></el-icon>
				</el-button>
			</div>
			<el-input v-model="state.groupKeyword" size="small" placeholder="搜索分组/主机" clearable class="wb-search" />
			<el-scrollbar class="wb-side-body">
				<el-tree
					ref="treeRef"
					:data="state.displayTree"
					:props="{ children: 'children', label: 'name' }"
					node-key="key"
					highlight-current
					:expand-on-click-node="true"
					:filter-node-method="filterNode"
					@node-click="onNodeClick"
				>
					<template #default="{ data }">
						<span class="wb-tree-node" @dblclick.stop="onNodeDblClick(data)">
							<template v-if="data.nodeType === 'host'">
								<el-icon class="wb-host-icon"><ele-Monitor /></el-icon>
								<span class="wb-tree-name" :title="`${data.name} (${data.ip})，双击选择登录凭证连接`">{{ data.name }}</span>
								<el-tag size="small" :type="data.onlineStatus === '1' ? 'success' : 'info'" class="wb-tree-tag">
									{{ data.onlineStatus === '1' ? '在线' : '离线' }}
								</el-tag>
							</template>
							<template v-else>
								<el-icon><ele-Folder /></el-icon>
								<span class="wb-tree-name">{{ data.name }}</span>
								<span v-if="data.hostCount" class="wb-tree-count">{{ data.hostCount }}</span>
							</template>
						</span>
					</template>
				</el-tree>
			</el-scrollbar>
		</div>

		<!-- 中间：多主机终端（标签页） -->
		<div class="wb-terminal">
			<div class="wb-terminal-tabs">
				<div
					v-for="tab in state.tabs"
					:key="tab.uid"
					class="wb-tab"
					:class="{ active: tab.uid === state.activeTabUid }"
					@click="switchTab(tab.uid)"
				>
					<span class="wb-tab-name" :title="tabTitle(tab)">{{ tabLabel(tab) }}</span>
					<el-tag size="small" :type="tab.statusType" class="wb-tab-status">{{ tab.status || '未连接' }}</el-tag>
					<el-icon class="wb-tab-close" @click.stop="closeTab(tab.uid)"><ele-Close /></el-icon>
				</div>
				<div v-if="state.tabs.length === 0" class="wb-tab-empty">未打开主机</div>
			</div>
			<div class="wb-terminal-header">
				<div class="wb-terminal-title">
					<span v-if="activeTab">{{ activeTab.instance.name }}（{{ activeTab.instance.ip }}）</span>
					<span v-else>未选择主机</span>
					<el-tag v-if="activeTab && activeTab.status" :type="activeTab.statusType" size="small" class="ml10">{{ activeTab.status }}</el-tag>
				</div>
				<div class="wb-terminal-ops">
					<el-popover placement="bottom-end" :width="280" trigger="click">
						<template #reference>
							<el-button size="small" plain title="字体设置">
								<el-icon><ele-MagicStick /></el-icon>
							</el-button>
						</template>
						<div class="wb-font-panel">
							<div class="wb-font-title">终端字体设置</div>
							<div class="wb-font-row">
								<span class="wb-font-label">字体</span>
								<el-select
									v-model="state.terminalFontFamily"
									size="small"
									class="wb-font-select"
									@change="applyFontSetting"
								>
									<el-option v-for="f in FONT_FAMILIES" :key="f.value" :label="f.label" :value="f.value" />
								</el-select>
							</div>
							<div class="wb-font-row">
								<span class="wb-font-label">字号</span>
								<el-input-number
									v-model="state.terminalFontSize"
									:min="FONT_SIZE_MIN"
									:max="FONT_SIZE_MAX"
									:step="1"
									size="small"
									controls-position="right"
									class="wb-font-size"
									@change="applyFontSetting"
								/>
							</div>
							<!-- 实时预览：直观呈现改后的终端观感 -->
							<div
								class="wb-font-preview"
								:style="{ fontFamily: state.terminalFontFamily, fontSize: state.terminalFontSize + 'px' }"
							>
								[root@host ~]# ls -al
							</div>
							<div class="wb-font-footer">
								<el-button size="small" link type="primary" @click="resetFontSetting">恢复默认</el-button>
							</div>
						</div>
					</el-popover>
					<el-select
						v-if="activeTab && activeTab.instance.keys.length > 1"
						v-model="activeTab.keyId"
						size="small"
						class="wb-key-select"
						@change="onSwitchKey"
					>
						<el-option v-for="key in activeTab.instance.keys" :key="key.id" :label="key.name" :value="key.id" />
					</el-select>
					<el-button size="small" type="primary" plain :disabled="!activeTab" @click="onReconnect">重新连接</el-button>
					<el-button size="small" type="danger" plain :disabled="!activeTab" @click="onDisconnect">断开</el-button>
				</div>
			</div>
			<div class="wb-terminal-body">
				<div v-if="!activeTab" class="wb-empty">请选择左侧分组下的主机</div>
			<template v-for="tab in state.tabs" :key="tab.uid">
				<div v-show="tab.uid === state.activeTabUid" :id="getTerminalContainerId(tab.uid)" class="wb-terminal-container"></div>
			</template>
			</div>
		</div>

		<!-- 最右侧：SFTP 文件管理（跟随当前激活主机） -->
		<sftp-panel
			:instance-id="activeTab ? activeTab.instance.id : null"
			:key-id="activeTab ? activeTab.keyId : null"
			:connected="activeTab ? activeTab.status === '已连接' : false"
			:host-label="activeTab ? `${activeTab.instance.name}（${activeTab.instance.ip}）` : ''"
			@toggle="onSftpToggle"
		/>

		<!-- 凭证选择框：服务端返回多个凭证，或双击主机后在连接前选择 -->
		<el-dialog
			v-model="state.keyDialogVisible"
			:title="state.keyDialogMode === 'preconnect' ? '选择登录凭证并连接' : '选择登录凭证'"
			width="560px"
			:close-on-click-modal="false"
			append-to-body
		>
			<div v-if="state.keyDialogMode === 'preconnect'" class="wb-key-hint">双击主机：请选择用于建立 SSH 连接的登录凭证</div>
			<div class="wb-key-list">
				<div
					v-for="key in state.keyOptions"
					:key="key.id"
					class="wb-key-card"
					:class="{ active: state.selectedKeyId === key.id }"
					@click="state.selectedKeyId = key.id"
				>
					<div class="wb-key-title">{{ key.name }}</div>
					<div class="wb-key-detail">
						<span>用户名：{{ key.user || '-' }}</span>
						<span>协议：{{ key.protocol || 'SSH' }}</span>
						<span>端口：{{ key.port || 22 }}</span>
						<el-tag size="small" :type="key.type === 1 ? 'warning' : 'success'">{{ key.type === 1 ? '密码' : '密钥' }}</el-tag>
					</div>
				</div>
			</div>
			<template #footer>
				<el-button @click="onCancelKey">取消</el-button>
				<el-button type="primary" :loading="activeTab && activeTab.connecting" @click="onConfirmKey">连接</el-button>
			</template>
		</el-dialog>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { ElMessage } from 'element-plus';
import 'xterm/css/xterm.css';
import { useMyInstanceApi } from '/@/api/myinstance';
import { Local, Session } from '/@/utils/storage';
import { NextLoading } from '/@/utils/loading';
import SftpPanel from '/@/components/sftpPanel/index.vue';

// 凭证
interface SshKey {
	id: number;
	name: string;
	user: string;
	protocol: string;
	port: number;
	type: number;
}

// 主机
interface SshInstance {
	id: number;
	name: string;
	ip: string;
	os: string;
	spec: string;
	status: string;
	onlineStatus: string;
	keys: SshKey[];
}

// 主机分组
interface SshGroup {
	id: number;
	name: string;
	parentId: number;
	children?: SshGroup[];
	instances: SshInstance[];
}

// 主机标签页（uid 标识一次连接，instance.id 仅标识主机，允许同主机多会话并存）
interface Tab {
	uid: number;
	instance: SshInstance;
	keyId: number | null;
	status: string;
	statusType: 'info' | 'success' | 'warning' | 'danger';
	connecting: boolean;
}

// 终端会话（非响应式，存放 xterm 与 socket 实例）
interface TermSession {
	terminal: Terminal;
	fitAddon: FitAddon;
	socket: WebSocket | null;
	sessionId: string; // 后端下发的会话ID，页面卸载时用于通知后端关闭
	opened: boolean;
	presetKeyId?: number; // 重连/切换凭证时预设的凭证ID，连接建立后自动连接
	ro?: ResizeObserver; // 监听容器尺寸变化以自适应终端（容器在弹窗关闭/面板展开后才获得真实尺寸）
}

const route = useRoute();
const myInstanceApi = useMyInstanceApi();

// 预置终端等宽字体（均为等宽字体，避免终端字符错位）
const FONT_FAMILIES = [
	{ label: 'Consolas', value: 'Consolas, "Courier New", monospace' },
	{ label: 'Courier New', value: '"Courier New", Courier, monospace' },
	{ label: 'Monaco', value: 'Monaco, Consolas, monospace' },
	{ label: 'Menlo', value: 'Menlo, Monaco, Consolas, monospace' },
	{ label: 'DejaVu Sans Mono', value: '"DejaVu Sans Mono", monospace' },
	{ label: 'Ubuntu Mono', value: '"Ubuntu Mono", monospace' },
	{ label: 'Source Code Pro', value: '"Source Code Pro", monospace' },
	{ label: '霞鹜文楷等宽', value: '"LXGW WenKai Mono", "Courier New", monospace' },
];
const DEFAULT_FONT = { fontFamily: FONT_FAMILIES[0].value, fontSize: 14 };
const FONT_SIZE_MIN = 10;
const FONT_SIZE_MAX = 28;

// 读取持久化的终端字体设置（带取值校验与默认回退，防止脏数据导致字号异常）
const loadFontSetting = () => {
	const saved = Local.get('terminalFont');
	const fontSize = Number(saved?.fontSize);
	return {
		fontFamily:
			typeof saved?.fontFamily === 'string' && saved.fontFamily ? saved.fontFamily : DEFAULT_FONT.fontFamily,
		fontSize:
			Number.isFinite(fontSize) && fontSize >= FONT_SIZE_MIN && fontSize <= FONT_SIZE_MAX
				? fontSize
				: DEFAULT_FONT.fontSize,
	};
};

const treeRef = ref();

// 每个标签页/连接分配唯一 uid，保证同一主机可同时打开多个独立 SSH 会话
let tabIdSeq = 0;
const nextTabId = () => ++tabIdSeq;
const getTerminalContainerId = (uid: number) => `terminal-${uid}`;

// 终端会话：每个标签页一个，按 uid 索引，独立于响应式 state
const sessions = new Map<number, TermSession>();

// el-tree 双击前会先触发两次 node-click，用短延时区分单击连接与双击选凭证
const CLICK_DELAY_MS = 250;
let clickTimer: ReturnType<typeof setTimeout> | null = null;

const state = reactive({
	groupTree: [] as SshGroup[],
	displayTree: [] as any[],
	groupKeyword: '',
	tabs: [] as Tab[],
	activeTabUid: null as number | null,
	selectedKeyId: null as number | null,
	pendingTabUid: null as number | null, // socket 模式：等待选凭证的标签 uid
	pendingInstanceId: null as number | null, // preconnect 模式：待新建会话的主机 id
	keyOptions: [] as SshKey[], // 可选登录凭证（socket 模式来自服务端，preconnect 模式来自分组树）
	keyDialogVisible: false,
	// socket：WebSocket 已建立、由服务端 credentials 触发；preconnect：双击后连接前选择
	keyDialogMode: null as 'socket' | 'preconnect' | null,
	// 终端字体设置（持久化到 localStorage）
	terminalFontFamily: DEFAULT_FONT.fontFamily,
	terminalFontSize: DEFAULT_FONT.fontSize,
});

const activeTab = computed<Tab | null>(() => state.tabs.find((t) => t.uid === state.activeTabUid) || null);

const getTab = (uid: number): Tab | undefined => state.tabs.find((t) => t.uid === uid);

// 按主机 id 查找该主机的全部标签（数组中靠后 = 较新打开）
const getTabsByInstance = (instanceId: number): Tab[] => state.tabs.filter((t) => t.instance.id === instanceId);

// 标签标题：同主机多会话时追加密钥名，避免多个同名标签无法区分
const tabLabel = (tab: Tab): string => {
	if (getTabsByInstance(tab.instance.id).length < 2) return tab.instance.name;
	const keyName = tab.instance.keys.find((k) => k.id === tab.keyId)?.name;
	return keyName ? `${tab.instance.name}（${keyName}）` : tab.instance.name;
};
const tabTitle = (tab: Tab): string => {
	const keyName = tab.instance.keys.find((k) => k.id === tab.keyId)?.name;
	return `${tab.instance.name} (${tab.instance.ip})${keyName ? ` - ${keyName}` : ''}`;
};

// 分组搜索过滤（同时匹配分组名与主机名）
const filterNode = (value: string, data: any) => {
	if (!value) return true;
	return data.name.indexOf(value) !== -1;
};
watch(
	() => state.groupKeyword,
	(val: string) => {
		treeRef.value?.filter(val);
	}
);

// 将后端分组树转换为左侧展示树：分组下直接挂载主机节点
const buildDisplayTree = (groups: SshGroup[]) => {
	return (groups || []).map((g: SshGroup) => {
		const children: any[] = [];
		if (g.children && g.children.length) {
			children.push(...buildDisplayTree(g.children));
		}
		if (g.instances && g.instances.length) {
			for (const inst of g.instances) {
				children.push({
					key: `h-${inst.id}`,
					nodeType: 'host',
					name: inst.name,
					ip: inst.ip,
					onlineStatus: inst.onlineStatus,
					raw: inst,
				});
			}
		}
		return {
			key: `g-${g.id}`,
			nodeType: 'group',
			name: g.name,
			hostCount: g.instances ? g.instances.length : 0,
			children,
		};
	});
};

// 获取用户有权限的主机分组树
const loadGroupTree = async () => {
	const res = await myInstanceApi.getMyGroupTree();
	if (res && res.code === 200) {
		state.groupTree = res.data || [];
		state.displayTree = buildDisplayTree(state.groupTree);
	}
};

// 点击树节点：主机节点延时打开连接（给双击留出判定窗口），分组节点由 el-tree 展开/折叠
const onNodeClick = (data: any) => {
	if (data.nodeType !== 'host') return;
	if (clickTimer) clearTimeout(clickTimer);
	const instance = data.raw as SshInstance;
	clickTimer = setTimeout(() => {
		clickTimer = null;
		openHost(instance);
	}, CLICK_DELAY_MS);
};

// 双击主机节点：在建立任何连接之前先弹出凭证选择框（单凭证主机同样需要明确选择）
const onNodeDblClick = (data: any) => {
	if (data.nodeType !== 'host') return;
	// el-tree 双击前会先触发两次 node-click，必须清掉待执行的单击连接
	if (clickTimer) {
		clearTimeout(clickTimer);
		clickTimer = null;
	}
	openHostWithKeyPicker(data.raw as SshInstance);
};

// 双击主机：直接复用分组树中该主机的可用凭证填充选择框，不创建标签页与 socket
// 确认时始终新建一个独立的 SSH 会话（即使该主机已打开），见 onConfirmKey
const openHostWithKeyPicker = (instance: SshInstance) => {
	if (instance.keys.length === 0) {
		// 与单击连接的零凭证分支保持一致：给出警告标签，不弹框
		const existing = getTabsByInstance(instance.id);
		let tab: Tab | undefined;
		if (existing.length) {
			tab = existing[existing.length - 1];
			switchTab(tab.uid);
		} else {
			const uid = createTab(instance, null);
			tab = getTab(uid);
		}
		if (tab) {
			tab.status = '该主机没有可用的登录凭证';
			tab.statusType = 'warning';
		}
		return;
	}
	// 已打开该主机时预选最近会话的凭证，但确认时仍新建独立会话
	const currentKeyId = getTabsByInstance(instance.id).slice(-1)[0]?.keyId;
	state.keyOptions = instance.keys;
	state.pendingTabUid = null;
	state.pendingInstanceId = instance.id;
	state.selectedKeyId =
		currentKeyId != null && instance.keys.some((key) => key.id === currentKeyId)
			? currentKeyId
			: (instance.keys[0]?.id ?? null);
	state.keyDialogMode = 'preconnect';
	state.keyDialogVisible = true;
};

// 从分组树中查找主机所在的「分组路径」（从根到包含该主机的分组）
const findGroupPath = (groups: SshGroup[], instanceId: number, trail: number[] = []): number[] | null => {
	for (const group of groups) {
		const t = [...trail, group.id];
		if (group.instances && group.instances.some((item: SshInstance) => item.id === instanceId)) {
			return t;
		}
		if (group.children && group.children.length) {
			const found = findGroupPath(group.children, instanceId, t);
			if (found) return found;
		}
	}
	return null;
};

// 从分组树中查找指定主机
const findInstance = (groups: SshGroup[], instanceId: number): SshInstance | null => {
	for (const group of groups) {
		const instance = group.instances.find((item: SshInstance) => item.id === instanceId);
		if (instance) return instance;
		if (group.children && group.children.length) {
			const found = findInstance(group.children, instanceId);
			if (found) return found;
		}
	}
	return null;
};

// 新建一个标签页并返回其 uid，所有新建标签处统一调用
const createTab = (
	instance: SshInstance,
	keyId: number | null,
	status = '',
	statusType: Tab['statusType'] = 'info',
	connecting = false
): number => {
	const uid = nextTabId();
	state.tabs.push({ uid, instance, keyId, status, statusType, connecting });
	state.activeTabUid = uid;
	return uid;
};

// 打开一台主机：已打开则切换到该主机最近打开的会话，否则新建标签页并立即建立 SSH 连接
const openHost = async (instance: SshInstance) => {
	const existing = getTabsByInstance(instance.id);
	if (existing.length) {
		switchTab(existing[existing.length - 1].uid);
		return;
	}
	const uid = createTab(instance, null);

	if (instance.keys.length === 0) {
		const tab = getTab(uid);
		if (tab) {
			tab.status = '该主机没有可用的登录凭证';
			tab.statusType = 'warning';
		}
		return;
	}
	// 立即建立终端与 SSH WebSocket 连接；若服务端返回多个凭证会再弹出选择框
	await nextTick();
	openConnection(uid, instance);
};

// 切换激活的标签页
const switchTab = (uid: number) => {
	state.activeTabUid = uid;
	nextTick(() => fitTerminal(uid));
};

// 关闭标签页：断开该会话的 SSH 连接（SFTP 跟随活动标签自动切换）
const closeTab = (uid: number) => {
	const sess = sessions.get(uid);
	if (sess) {
		if (sess.socket) {
			try {
				sess.socket.send(JSON.stringify({ type: 'close' }));
			} catch (e) {
				// 忽略
			}
			sess.socket.close();
		}
		try {
			sess.ro?.disconnect();
		} catch (e) {
			// 忽略
		}
		try {
			sess.terminal.dispose();
		} catch (e) {
			// 忽略
		}
		sessions.delete(uid);
	}
	const idx = state.tabs.findIndex((t) => t.uid === uid);
	if (idx > -1) state.tabs.splice(idx, 1);
	if (state.activeTabUid === uid) {
		const next = state.tabs[state.tabs.length - 1];
		state.activeTabUid = next ? next.uid : null;
	}
	if (state.pendingTabUid === uid) {
		state.pendingTabUid = null;
		state.keyDialogMode = null;
		state.keyDialogVisible = false;
	}
};

// 确认选择的凭证：preconnect 模式始终新建一个独立 SSH 会话；socket 模式沿用已建立的 WebSocket
const onConfirmKey = () => {
	const mode = state.keyDialogMode;
	const pendingUid = state.pendingTabUid;
	const pendingInstanceId = state.pendingInstanceId;
	const keyId = state.selectedKeyId ?? null;
	if (keyId == null) return;

	if (mode === 'preconnect') {
		state.keyDialogVisible = false;
		state.keyDialogMode = null;
		state.pendingTabUid = null;
		state.pendingInstanceId = null;
		const instance = findInstance(state.groupTree, pendingInstanceId);
		if (!instance) {
			ElMessage.warning('未找到该主机，请刷新分组列表');
			return;
		}
		// 双击选凭证：无论该主机是否已有连接，都新建标签页与独立的 SSH 会话
		const uid = createTab(instance, keyId, '连接中...', 'info', true);
		nextTick(() => openConnection(uid, instance, keyId));
		return;
	}

	if (pendingUid == null) return;
	const sess = sessions.get(pendingUid);
	if (!sess || !sess.socket) return;
	state.keyDialogVisible = false;
	state.keyDialogMode = null;
	state.pendingTabUid = null;
	const tab = getTab(pendingUid);
	if (tab) {
		tab.keyId = keyId;
		tab.connecting = true;
		tab.status = '连接中...';
		tab.statusType = 'info';
	}
	sendConnect(pendingUid, keyId);
};

// 取消凭证选择：socket 模式需关闭 socket 并移除标签；preconnect 模式尚未创建任何资源，仅关弹框
const onCancelKey = () => {
	const uid = state.pendingTabUid;
	const mode = state.keyDialogMode;
	state.keyDialogVisible = false;
	state.keyDialogMode = null;
	state.pendingTabUid = null;
	state.pendingInstanceId = null;
	if (uid == null || mode !== 'socket') return;
	const sess = sessions.get(uid);
	if (sess && sess.socket) {
		try {
			sess.socket.send(JSON.stringify({ type: 'close' }));
		} catch (e) {
			// 忽略
		}
		sess.socket.close();
		sess.socket = null;
	}
	closeTab(uid);
};

// 切换凭证（当前会话存在多个凭证时重新连接）
const onSwitchKey = () => {
	const tab = activeTab.value;
	if (!tab || tab.keyId == null) return;
	openConnection(tab.uid, tab.instance, tab.keyId);
};

// 重新连接当前会话
const onReconnect = () => {
	const tab = activeTab.value;
	if (!tab) return;
	const keyId = tab.keyId || (tab.instance.keys[0]?.id ?? null);
	if (!keyId) {
		ElMessage.warning('该主机没有可用的登录凭证');
		return;
	}
	tab.keyId = keyId;
	openConnection(tab.uid, tab.instance, keyId);
};

// 断开当前连接
const onDisconnect = () => {
	const uid = state.activeTabUid;
	if (uid == null) return;
	const sess = sessions.get(uid);
	if (sess && sess.socket) {
		try {
			sess.socket.send(JSON.stringify({ type: 'close' }));
		} catch (e) {
			// 忽略
		}
		sess.socket.close();
		sess.socket = null;
	}
	const tab = getTab(uid);
	if (tab) {
		tab.status = '已断开';
		tab.statusType = 'info';
	}
};

// SFTP 面板展开/收起时，终端需要重新自适应宽度
const onSftpToggle = () => {
	setTimeout(() => {
		if (state.activeTabUid != null) fitTerminal(state.activeTabUid);
	}, 350);
};

// WebSocket 地址
const getWebSocketUrl = (instanceId: number, cols: number, rows: number) => {
	const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
	const wsUrl = import.meta.env.VITE_WS_URL;
	const host = wsUrl ? new URL(wsUrl).host : window.location.host;
	const token = Session.get('token') || '';
	return `${protocol}//${host}/api/instance/terminal?instanceId=${instanceId}&token=${encodeURIComponent(token)}&cols=${cols}&rows=${rows}`;
};

// 建立/重建某个标签页的 SSH 连接（uid 唯一标识一次连接，instance.id 只用于 WebSocket URL）
// presetKeyId：若传入，则连接建立（或收到凭证列表）后直接以该凭证连接（用于重连/切换凭证/双击新建）；
// 若不传，则由服务端返回的凭证列表决定是否弹出选择框
const openConnection = async (uid: number, instance: SshInstance, presetKeyId?: number) => {
	// 防止路由 query 等其它入口触发连接时，残留的单击定时器或凭证弹框继续生效
	if (clickTimer) {
		clearTimeout(clickTimer);
		clickTimer = null;
	}
	if (state.keyDialogMode === 'preconnect' && state.pendingTabUid === uid) {
		state.keyDialogVisible = false;
		state.keyDialogMode = null;
		state.pendingTabUid = null;
		state.pendingInstanceId = null;
	}
	let sess = sessions.get(uid);
	if (!sess) {
		const terminal = new Terminal({
			cursorBlink: true,
			fontSize: state.terminalFontSize,
			fontFamily: state.terminalFontFamily,
			theme: { background: '#1e1e1e', foreground: '#d4d4d4', cursor: '#ffffff' },
			rows: 30,
			cols: 100,
		});
		const fitAddon = new FitAddon();
		terminal.loadAddon(fitAddon);
		sess = { terminal, fitAddon, socket: null, sessionId: '', opened: false, presetKeyId };
		sessions.set(uid, sess);
	} else {
		if (sess.socket) {
			try {
				sess.socket.send(JSON.stringify({ type: 'close' }));
			} catch (e) {
				// 忽略
			}
			sess.socket.close();
			sess.socket = null;
		}
		try {
			sess.terminal.clear();
		} catch (e) {
			// 忽略
		}
		sess.presetKeyId = presetKeyId;
	}

	await nextTick();
	const container = document.getElementById(getTerminalContainerId(uid));
	if (container && !sess.opened) {
		sess.terminal.open(container);
		sess.opened = true;
		// 容器刚挂载，做几次自适应以确保尺寸正确（避免终端空白）
		nextTick(() => safeFit(uid));
		requestAnimationFrame(() => safeFit(uid));
		setTimeout(() => safeFit(uid), 60);
		// 监听容器尺寸变化：当凭证弹窗关闭、SFTP 面板展开/收起、切换标签页等
		// 导致容器尺寸变化（或从无尺寸变为有尺寸）时，自动重新自适应，避免终端空白/不可见
		try {
			const ro = new ResizeObserver(() => safeFit(uid));
			ro.observe(container);
			sess.ro = ro;
		} catch (e) {
			// 不支持 ResizeObserver 时忽略，依赖上面的定时自适应
		}
	} else if (container && sess.opened) {
		// 已打开过（例如重连），容器可能刚切换为可见，立即自适应一次
		safeFit(uid);
	}
	sess.terminal.writeln(`正在连接 ${instance.name}(${instance.ip}) ...`);

	const tab = getTab(uid);
	if (tab) {
		tab.keyId = presetKeyId ?? tab.keyId;
		// 仅重连/切换凭证（已预选 keyId）时立即进入“连接中”；
		// 初始打开需等待用户在凭证框中确认，避免确认按钮被 loading 锁死
		if (presetKeyId) {
			tab.connecting = true;
			tab.status = '连接中...';
			tab.statusType = 'info';
		}
	}

	const socket = new WebSocket(getWebSocketUrl(instance.id, sess.terminal.cols || 100, sess.terminal.rows || 30));
	sess.socket = socket;

	socket.onopen = () => {
		if (uid === state.activeTabUid) safeFit(uid);
	};

	socket.onmessage = (event: MessageEvent) => {
		try {
			const msg = JSON.parse(event.data);
			switch (msg.type) {
				case 'credentials': {
					const keys: SshKey[] = (msg.payload && msg.payload.keys) || [];
					state.keyOptions = keys;
					if (sess!.presetKeyId) {
						// 重连/切换凭证/双击新建：直接连接
						sendConnect(uid, sess!.presetKeyId);
					} else {
						// 多个凭证：弹出选择框（socket 模式，确认时走 sendConnect）
						state.pendingTabUid = uid;
						state.pendingInstanceId = null;
						state.selectedKeyId = keys[0]?.id ?? null;
						state.keyDialogMode = 'socket';
						state.keyDialogVisible = true;
					}
					break;
				}
				case 'success': {
					const t = getTab(uid);
					if (t) {
						t.connecting = false;
						t.status = '已连接';
						t.statusType = 'success';
					}
					// 保存后端下发的会话ID，供页面卸载时通知后端关闭（防止幽灵会话）
					if (msg.sessionId && sess) {
						sess.sessionId = msg.sessionId;
					}
					state.keyDialogVisible = false;
					if (uid === state.activeTabUid) safeFit(uid);
					break;
				}
				case 'data':
				case 'blocked':
					sess!.terminal.write(msg.data);
					break;
				case 'terminated': {
					const t = getTab(uid);
					if (t) {
						t.connecting = false;
						t.status = '会话已终止';
						t.statusType = 'warning';
					}
					sess!.terminal.write(msg.data || '');
					break;
				}
				case 'error': {
					const t = getTab(uid);
					if (t) {
						t.connecting = false;
						t.status = '连接失败';
						t.statusType = 'danger';
					}
					state.keyDialogVisible = false;
					sess!.terminal.writeln(`\r\n\x1b[31m${msg.data || msg.msg || '连接失败'}\x1b[0m`);
					break;
				}
			}
		} catch (e) {
			sess!.terminal.write(event.data);
		}
	};

	socket.onerror = () => {
		const t = getTab(uid);
		if (t) {
			t.connecting = false;
			t.status = '连接异常';
			t.statusType = 'danger';
		}
	};

	socket.onclose = () => {
		const t = getTab(uid);
		if (t) t.connecting = false;
	};

	sess.terminal.onData((data: string) => {
		if (socket.readyState === WebSocket.OPEN) {
			socket.send(JSON.stringify({ type: 'data', data }));
		}
	});
};

// 发送连接消息（携带选择的凭证ID）
const sendConnect = (uid: number, keyId: number) => {
	const sess = sessions.get(uid);
	if (sess && sess.socket && sess.socket.readyState === WebSocket.OPEN && keyId) {
		sess.socket.send(
			JSON.stringify({
				type: 'connect',
				keyId,
				cols: sess.terminal.cols || 100,
				rows: sess.terminal.rows || 30,
			})
		);
	}
};

// 终端自适应尺寸并同步给服务端
const fitTerminal = (uid: number) => {
	if (uid !== state.activeTabUid) return; // 仅对当前可见终端做自适应
	const sess = sessions.get(uid);
	if (!sess || !sess.opened) return;
	sess.fitAddon.fit();
	if (sess.socket && sess.socket.readyState === WebSocket.OPEN) {
		sess.socket.send(JSON.stringify({ type: 'resize', cols: sess.terminal.cols, rows: sess.terminal.rows }));
	}
};

// 带异常保护的终端自适应（容器尺寸异常时静默忽略）
const safeFit = (uid: number) => {
	try {
		fitTerminal(uid);
	} catch (e) {
		// 忽略尺寸异常
	}
};

// 应用字体设置到所有已打开终端并持久化；随后重新自适应
// （字体变化不会改变容器外框尺寸，ResizeObserver 不会触发，必须显式 fit，
//    fitTerminal 内部会顺带把新的 cols/rows 通过 WebSocket 同步给远端 PTY）
const applyFontSetting = () => {
	Local.set('terminalFont', { fontFamily: state.terminalFontFamily, fontSize: state.terminalFontSize });
	sessions.forEach((sess) => {
		try {
			sess.terminal.options.fontSize = state.terminalFontSize;
			sess.terminal.options.fontFamily = state.terminalFontFamily;
		} catch (e) {
			// 忽略单个会话的设置异常
		}
	});
	const uid = state.activeTabUid;
	if (uid != null) {
		nextTick(() => safeFit(uid));
	}
};

// 恢复默认字体设置
const resetFontSetting = () => {
	state.terminalFontFamily = DEFAULT_FONT.fontFamily;
	state.terminalFontSize = DEFAULT_FONT.fontSize;
	applyFontSetting();
};

// 窗口大小变化时同步当前终端尺寸
const onWindowResize = () => {
	if (state.activeTabUid != null) fitTerminal(state.activeTabUid);
};
window.addEventListener('resize', onWindowResize);

// 页面卸载（关闭标签页/刷新）时同步通知后端关闭会话。
// WebSocket 的 close 消息在直接关闭标签页时来不及发送，会导致后端会话卡在"进行中"。
// fetch keepalive 会在页面卸载后继续发出请求。
const notifySessionsClosedOnUnload = () => {
	const token = Session.get('token') || '';
	const apiBase = import.meta.env.VITE_API_URL || '';
	sessions.forEach((s) => {
		if (!s.sessionId) return;
		fetch(`${apiBase}/api/session-record/close-on-unload`, {
			method: 'POST',
			keepalive: true,
			headers: {
				'Content-Type': 'application/json',
				...(token ? { Authorization: token } : {}),
			},
			body: JSON.stringify({ sessionId: s.sessionId }),
		}).catch(() => {
			// 页面卸载阶段忽略错误，后端还有幽灵会话巡检兜底
		});
	});
};

onMounted(async () => {
	window.addEventListener('beforeunload', notifySessionsClosedOnUnload);
	window.addEventListener('pagehide', notifySessionsClosedOnUnload);
	// 本页为全屏静态路由（不经过 layout），layout 中的 NextLoading.done 不会执行，
	// 需在此处主动移除全局 loading 遮罩，否则其占满一屏会把 #app 顶出视口导致页面空白
	NextLoading.done();
	// 恢复持久化的终端字体设置
	const savedFont = loadFontSetting();
	state.terminalFontFamily = savedFont.fontFamily;
	state.terminalFontSize = savedFont.fontSize;
	await loadGroupTree();
	// 支持从主机列表页跳转时自动选中并连接指定主机
	const instanceId = Number(route.query.instanceId);
	if (instanceId) {
		const instance = findInstance(state.groupTree, instanceId);
		if (instance) {
			await nextTick();
			// 展开包含该主机的所有祖先分组，并高亮该主机节点
			const path = findGroupPath(state.groupTree, instanceId);
			if (path) {
				for (const gid of path) {
					treeRef.value?.getNode(`g-${gid}`)?.expand();
				}
			}
			treeRef.value?.setCurrentKey(`h-${instanceId}`);
			openHost(instance);
		}
	}
});

onBeforeUnmount(() => {
	window.removeEventListener('beforeunload', notifySessionsClosedOnUnload);
	window.removeEventListener('pagehide', notifySessionsClosedOnUnload);
	if (clickTimer) {
		clearTimeout(clickTimer);
		clickTimer = null;
	}
	window.removeEventListener('resize', onWindowResize);
	sessions.forEach((s) => {
		if (s.socket) {
			try {
				s.socket.send(JSON.stringify({ type: 'close' }));
			} catch (e) {
				// 忽略
			}
			s.socket.close();
		}
		try {
			s.terminal.dispose();
		} catch (e) {
			// 忽略
		}
	});
	sessions.clear();
});
</script>

<style scoped lang="scss">
.ssh-workbench {
	position: absolute;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	display: flex;
	overflow: hidden;
	background-color: #1e1e1e;
}
.wb-side {
	width: 280px;
	display: flex;
	flex-direction: column;
	background-color: #1e1e1e;
	border-right: 1px solid #333;
}
.wb-panel-title {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 40px;
	padding: 0 10px;
	font-size: 14px;
	font-weight: bold;
	color: #d4d4d4;
	border-bottom: 1px solid #333;
}
.wb-search {
	padding: 8px 10px;

	:deep(.el-input__wrapper) {
		background-color: #252526;
		box-shadow: 0 0 0 1px #3c3c3c inset;
	}

	:deep(.el-input__inner) {
		color: #d4d4d4;

		&::placeholder {
			color: #7a7a7a;
		}
	}
}
.wb-side-body {
	flex: 1;
	overflow: hidden;
}
// 左侧主机分组树深色主题
.wb-side {
	:deep(.el-tree) {
		background-color: transparent;
		color: #d4d4d4;
	}

	:deep(.el-tree-node__content) {
		height: 30px;
		background-color: transparent;

		&:hover {
			background-color: #2a2d2e;
		}
	}

	:deep(.el-tree-node.is-current > .el-tree-node__content) {
		background-color: #094771;
	}

	:deep(.el-tree-node__expand-icon) {
		color: #909399;
	}

	:deep(.el-tree-node__expand-icon.is-leaf) {
		color: transparent;
	}
}
.wb-tree-node {
	display: flex;
	align-items: center;
	width: 100%;
	font-size: 13px;
}
.wb-tree-name {
	margin-left: 4px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}
.wb-tree-count {
	margin-left: auto;
	padding-right: 8px;
	font-size: 12px;
	color: #909399;
}
.wb-host-icon {
	margin-right: 6px;
}
.wb-tree-tag {
	margin-left: auto;
	margin-right: 8px;
}

/* 终端区 */
.wb-terminal {
	flex: 1;
	min-width: 0;
	display: flex;
	flex-direction: column;
	background-color: #1e1e1e;
}
.wb-terminal-tabs {
	display: flex;
	align-items: stretch;
	height: 36px;
	background-color: #2d2d2d;
	border-bottom: 1px solid #111;
	overflow-x: auto;
}
.wb-tab {
	display: flex;
	align-items: center;
	gap: 6px;
	padding: 0 8px;
	max-width: 200px;
	cursor: pointer;
	color: #bdbdbd;
	border-right: 1px solid #111;
	position: relative;
	white-space: nowrap;
}
.wb-tab.active {
	background-color: #1e1e1e;
	color: #fff;
}
.wb-tab-name {
	overflow: hidden;
	text-overflow: ellipsis;
	font-size: 13px;
}
.wb-tab-status {
	transform: scale(0.85);
	transform-origin: center;
}
.wb-tab-close {
	font-size: 13px;
	border-radius: 50%;
	padding: 1px;
}
.wb-tab-close:hover {
	background-color: rgba(255, 255, 255, 0.15);
	color: #fff;
}
.wb-tab-empty {
	display: flex;
	align-items: center;
	padding: 0 12px;
	color: #777;
	font-size: 12px;
}
.wb-terminal-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	height: 44px;
	padding: 0 12px;
	color: #d4d4d4;
	background-color: #252526;
	border-bottom: 1px solid #333;
}
.wb-terminal-title {
	display: flex;
	align-items: center;
	font-size: 13px;
}
.wb-terminal-ops {
	display: flex;
	align-items: center;
	gap: 8px;
}
.wb-key-select {
	width: 140px;
}
/* 字体设置 Popover：浅色系统面板，与「选择登录凭证」弹窗保持一致 */
.wb-font-panel {
	font-size: 13px;
	color: #303133;
}
.wb-font-title {
	font-weight: 600;
	margin-bottom: 12px;
}
.wb-font-row {
	display: flex;
	align-items: center;
	margin-bottom: 10px;
}
.wb-font-label {
	width: 40px;
	flex-shrink: 0;
	color: #606266;
}
.wb-font-select {
	flex: 1;
}
.wb-font-size {
	flex: 1;
	width: 100%;
}
.wb-font-preview {
	margin-top: 4px;
	padding: 8px 10px;
	border-radius: 4px;
	background-color: #1e1e1e;
	color: #d4d4d4;
	overflow: hidden;
	white-space: nowrap;
	text-overflow: ellipsis;
}
.wb-font-footer {
	margin-top: 8px;
	text-align: right;
}
.wb-terminal-body {
	flex: 1;
	min-height: 0;
	position: relative;
	overflow: hidden;
	display: flex;
	flex-direction: column;
}
.wb-terminal-container {
	flex: 1;
	min-height: 0;
	width: 100%;
	position: relative;
	overflow: hidden;
	:deep(.xterm) {
		height: 100%;
	}
}
.wb-empty {
	padding: 20px 10px;
	text-align: center;
	font-size: 13px;
	color: #7a7a7a;
}
.wb-key-hint {
	margin-bottom: 10px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}
.wb-key-list {
	display: flex;
	flex-direction: column;
	gap: 10px;
}
.wb-key-card {
	padding: 10px 12px;
	border: 1px solid var(--el-border-color-lighter);
	border-radius: 6px;
	cursor: pointer;
}
.wb-key-card.active {
	border-color: var(--el-color-primary);
	background-color: var(--el-color-primary-light-9);
}
.wb-key-title {
	font-size: 14px;
	font-weight: bold;
	margin-bottom: 6px;
}
.wb-key-detail {
	display: flex;
	align-items: center;
	gap: 14px;
	font-size: 12px;
	color: var(--el-text-color-secondary);
}
</style>
