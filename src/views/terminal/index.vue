<template>
    <div class="terminal-page">
        <!-- 顶部标签栏 -->
        <div class="terminal-main">
        <div class="terminal-tabs">
            <el-tabs
                v-model="state.activeTab"
                type="card"
                closable
                @tab-remove="removeTab"
            >
                <el-tab-pane
                    v-for="tab in state.tabs"
                    :key="tab.instanceId"
                    :label="tab.label"
                    :name="tab.instanceId.toString()"
                >
                    <div class="terminal-container" :id="`terminal-${tab.instanceId}`"></div>
                </el-tab-pane>
            </el-tabs>
        </div>

        <!-- 操作按钮 -->
        <div class="terminal-actions" :style="{ right: sftpState.visible ? '440px' : '20px' }">
            <el-button type="danger" size="small" @click="closePage" plain>
                <el-icon><ele-Close /></el-icon>
                关闭页面
            </el-button>
            <el-button type="primary" size="small" @click="state.showAddDialog = true">
                <el-icon><ele-Plus /></el-icon>
                添加连接
            </el-button>
        </div>

        <!-- 凭证选择对话框 -->
        <el-dialog
            v-model="activeTabState.showKeySelector"
            title="选择登录凭证"
            width="600px"
            :close-on-click-modal="false"
            class="key-selector-dialog"
        >
            <div class="key-list">
                <div
                    v-for="key in activeTabState.availableKeys"
                    :key="key.id"
                    class="key-card"
                    :class="{ active: activeTabState.selectedKeyId === key.id }"
                    @click="activeTabState.selectedKeyId = key.id"
                >
                    <div class="key-header">
                        <div class="key-icon">
                            <el-icon size="24">
                                <component :is="key.type === 1 ? 'ele-Lock' : 'ele-Unlock'" />
                            </el-icon>
                        </div>
                        <div class="key-title">{{ key.name }}</div>
                    </div>
                    <div class="key-details">
                        <div class="detail-item">
                            <span class="detail-label">用户名</span>
                            <span class="detail-value">{{ key.user || '-' }}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">协议</span>
                            <span class="detail-value">{{ key.protocol || 'SSH' }}</span>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">认证方式</span>
                            <el-tag :type="key.type === 1 ? 'warning' : 'success'" size="small">
                                {{ key.type === 1 ? '密码' : '密钥' }}
                            </el-tag>
                        </div>
                        <div class="detail-item">
                            <span class="detail-label">端口</span>
                            <span class="detail-value">{{ key.port || 22 }}</span>
                        </div>
                    </div>
                </div>
            </div>
            <template #footer>
                <el-button size="large" @click="activeTabState.showKeySelector = false">取消</el-button>
                <el-button type="primary" size="large" @click="connectSSH" :loading="activeTabState.connecting">
                    连接
                </el-button>
            </template>
        </el-dialog>

        <!-- 添加连接对话框 -->
        <el-dialog
            v-model="state.showAddDialog"
            title="添加 SSH 连接"
            width="500px"
            :close-on-click-modal="false"
        >
            <el-form :model="state.addForm" label-width="100px">
                <el-form-item label="选择主机">
                    <el-select
                        v-model="state.addForm.instanceId"
                        placeholder="请选择主机"
                        filterable
                        clearable
                        style="width: 100%"
                        @change="onHostSelectChange"
                    >
                        <el-option
                            v-for="host in state.hostList"
                            :key="host.id"
                            :label="`${host.name} (${host.ip})`"
                            :value="host.id"
                        />
                    </el-select>
                </el-form-item>
            </el-form>
            <template #footer>
                <el-button @click="state.showAddDialog = false">取消</el-button>
                <el-button type="primary" @click="addConnection" :loading="state.connecting">连接</el-button>
            </template>
        </el-dialog>

        <!-- 新建文件夹对话框 -->
        <el-dialog v-model="sftpState.showMkdirDialog" title="新建文件夹" width="400px">
            <el-input v-model="sftpState.newDirName" placeholder="请输入文件夹名称" />
            <template #footer>
                <el-button @click="sftpState.showMkdirDialog = false">取消</el-button>
                <el-button type="primary" @click="doMkdir">确定</el-button>
            </template>
        </el-dialog>

        <!-- 重命名对话框 -->
        <el-dialog v-model="sftpState.showRenameDialog" title="重命名" width="400px">
            <el-input v-model="sftpState.newFileName" placeholder="请输入新名称" />
            <template #footer>
                <el-button @click="sftpState.showRenameDialog = false">取消</el-button>
                <el-button type="primary" @click="doRename">确定</el-button>
            </template>
        </el-dialog>

        <!-- 下载确认对话框 -->
        <el-dialog v-model="downloadDialog.visible" title="文件下载" width="400px" :close-on-click-modal="false">
            <div class="download-confirm">
                <el-icon size="32" class="download-icon"><ele-Download /></el-icon>
                <div class="download-info">
                    <p class="download-filename">{{ downloadDialog.fileName }}</p>
                    <p class="download-filesize">{{ formatSize(downloadDialog.fileSize) }}</p>
                </div>
            </div>
            <template #footer>
                <el-button @click="downloadDialog.visible = false">取消</el-button>
                <el-button type="primary" @click="doDownloadFile">确定下载</el-button>
            </template>
        </el-dialog>

        <!-- 文件传输进度对话框 -->
        <el-dialog
            v-model="transferProgress.visible"
            :title="transferProgress.type === 'upload' ? '文件上传中' : '文件下载中'"
            width="420px"
            :close-on-click-modal="false"
            :show-close="false"
            :close-on-press-escape="false"
        >
            <div class="transfer-progress">
                <div class="transfer-file-info">
                    <el-icon size="18" class="file-type-icon">
                        <ele-Document />
                    </el-icon>
                    <span class="file-name" :title="transferProgress.fileName">{{ transferProgress.fileName }}</span>
                </div>
                <el-progress
                    :percentage="transferProgress.percentage"
                    :stroke-width="14"
                    :status="transferProgress.status === 'exception' ? 'exception' : ''"
                />
                <div class="transfer-stats">
                    <span>{{ formatSize(transferProgress.transferred) }} / {{ formatSize(transferProgress.fileSize) }}</span>
                    <span>{{ transferProgress.percentage }}%</span>
                </div>
                <div class="transfer-actions">
                    <el-button size="small" @click="runInBackground" type="warning" plain v-if="transferProgress.type === 'upload' && transferProgress.status === 'uploading'">后台运行</el-button>
                    <el-button size="small" @click="cancelTransfer" type="danger" plain v-if="transferProgress.status === 'uploading' || transferProgress.status === 'downloading'">取消</el-button>
                    <el-button size="small" @click="confirmTransfer" type="primary" plain v-else>确定</el-button>
                </div>
            </div>
        </el-dialog>

        <!-- SFTP 抽屉（当前激活标签的 SFTP） -->
        <div v-if="state.tabs.length > 0" class="sftp-wrapper" :class="{ collapsed: !sftpState.visible }">
            <!-- 切换按钮 -->
            <div class="sftp-toggle" @click="toggleSftp">
                <el-icon size="14">
                    <ele-ArrowRight v-if="!sftpState.visible" />
                    <ele-ArrowLeft v-else />
                </el-icon>
                <span class="toggle-text">{{ sftpState.visible ? '收起' : '文件' }}</span>
            </div>

            <!-- SFTP 面板 -->
            <div class="sftp-panel">
                <div class="sftp-content" v-show="sftpState.visible">
                    <!-- SFTP 标题栏 -->
                    <div class="sftp-header">
                        <span class="sftp-title">SFTP 文件管理</span>
                        <span class="sftp-host">{{ activeTabState.label }}</span>
                    </div>

                    <!-- 工具栏 -->
                    <div class="sftp-toolbar">
                        <el-button size="small" plain @click="goBack" :disabled="sftpState.currentPath === '/'">
                            <el-icon><ele-Back /></el-icon>
                        </el-button>
                        <el-button size="small" plain @click="refreshSftp">
                            <el-icon><ele-Refresh /></el-icon>
                        </el-button>
                        <el-button size="small" plain type="primary" @click="showMkdirDialog">
                            <el-icon><ele-FolderAdd /></el-icon>
                        </el-button>
                        <el-upload
                            class="upload-inline"
                            action="#"
                            :auto-upload="false"
                            :show-file-list="false"
                            :on-change="handleUploadChange"
                            :multiple="false"
                        >
                            <el-button size="small" plain type="success">
                                <el-icon><ele-Upload /></el-icon>
                            </el-button>
                        </el-upload>
                        <el-popover
                            placement="bottom-end"
                            :width="420"
                            trigger="click"
                        >
                            <template #reference>
                                <el-badge :value="uploadTasks.length" :hidden="!uploadTasks.length">
                                    <el-button ref="taskButtonRef" size="small" plain title="上传任务">
                                        <el-icon><ele-Clock /></el-icon>
                                    </el-button>
                                </el-badge>
                            </template>
                            <div class="upload-tasks-popover">
                                <div class="tasks-header">上传任务</div>
                                <el-empty v-if="uploadTasks.length === 0" description="暂无上传任务" :image-size="60" />
                                <div v-else class="tasks-list">
                                    <div v-for="task in uploadTasks" :key="task.id" class="task-item">
                                        <div class="task-info">
                                            <el-icon size="16"><ele-Document /></el-icon>
                                            <span class="task-name" :title="task.fileName">{{ task.fileName }}</span>
                                            <el-tag v-if="task.status === 'uploading'" size="small" type="warning">上传中</el-tag>
                                            <el-tag v-else-if="task.status === 'completed'" size="small" type="success">已完成</el-tag>
                                            <el-tag v-else-if="task.status === 'failed'" size="small" type="danger">失败</el-tag>
                                            <el-tag v-else-if="task.status === 'canceled'" size="small" type="info">已取消</el-tag>
                                            <el-icon v-if="task.status !== 'uploading'" size="14" class="task-remove" @click="removeUploadTask(task.id)"><ele-Close /></el-icon>
                                        </div>
                                        <el-progress
                                            :percentage="task.percentage"
                                            :stroke-width="6"
                                            :status="task.status === 'failed' ? 'exception' : task.status === 'completed' ? 'success' : ''"
                                        />
                                        <div class="task-stats">
                                            <span>{{ formatSize(task.transferred) }} / {{ formatSize(task.fileSize) }}</span>
                                            <span v-if="task.errorMsg" class="task-error">{{ task.errorMsg }}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </el-popover>
                    </div>

                    <!-- 面包屑 -->
                    <div class="sftp-breadcrumb">
                        <el-breadcrumb separator="/">
                            <el-breadcrumb-item
                                v-for="(item, index) in sftpState.breadcrumbs"
                                :key="index"
                                @click="jumpToBreadcrumb(index)"
                                :class="{ clickable: index < sftpState.breadcrumbs.length - 1 }"
                            >
                                {{ item === '' ? '根目录' : item }}
                            </el-breadcrumb-item>
                        </el-breadcrumb>
                    </div>

                    <!-- 文件列表 -->
                    <el-table
                        :data="sftpState.fileList"
                        size="small"
                        class="sftp-table"
                        height="100%"
                        v-loading="sftpState.loading"
                    >
                        <el-table-column label="名称" min-width="140" show-overflow-tooltip>
                            <template #default="scope">
                                <div
                                    class="file-name-cell"
                                    :class="{ 'folder-link': scope.row.isDir }"
                                    @click="scope.row.isDir && enterDirectory(scope.row)"
                                >
                                    <el-icon size="16" class="file-icon">
                                        <ele-Folder v-if="scope.row.isDir" />
                                        <ele-Document v-else />
                                    </el-icon>
                                    <span>{{ scope.row.name }}</span>
                                </div>
                            </template>
                        </el-table-column>
                        <el-table-column label="大小" width="80">
                            <template #default="scope">
                                <span v-if="!scope.row.isDir">{{ formatSize(scope.row.size) }}</span>
                                <span v-else>-</span>
                            </template>
                        </el-table-column>
                        <el-table-column label="操作" width="90">
                            <template #default="scope">
                                <el-icon
                                    v-if="!scope.row.isDir"
                                    size="16"
                                    class="action-icon"
                                    @click="showDownloadConfirm(scope.row)"
                                >
                                    <ele-Download />
                                </el-icon>
                                <el-icon size="16" class="action-icon" @click="showRenameDialog(scope.row)">
                                    <ele-Edit />
                                </el-icon>
                                <el-icon size="16" class="action-icon action-delete" @click="removeFile(scope.row)">
                                    <ele-Delete />
                                </el-icon>
                            </template>
                        </el-table-column>
                    </el-table>

                    <!-- 状态栏 -->
                    <div class="sftp-status">
                        <span>{{ sftpState.fileList.length }} 个项目</span>
                        <span class="sftp-path" :title="sftpState.currentPath">{{ sftpState.currentPath }}</span>
                    </div>
                </div>
            </div>
        </div>
        </div>

        <!-- 空状态 -->
        <el-empty
            v-if="state.tabs.length === 0"
            description="暂无 SSH 连接，点击右上角按钮添加连接"
        />
    </div>

    <!-- 飞入动画元素 -->
    <div v-if="flyStyle.show" class="fly-dot" :style="{ left: flyStyle.left, top: flyStyle.top }"></div>
</template>

<script setup lang="ts" name="terminal">
import { reactive, onMounted, onBeforeUnmount, onActivated, onDeactivated, nextTick, ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import 'xterm/css/xterm.css';
import { useInstanceApi } from '/@/api/instance';
import { useMyInstanceApi } from '/@/api/myinstance';
import { useSftpApi } from '/@/api/sftp';
import { Session } from '/@/utils/storage';
import mittBus from '/@/utils/mitt';
import { ElMessage, ElMessageBox } from 'element-plus';

const route = useRoute();
const router = useRouter();
const instanceApi = useInstanceApi();
const myInstanceApi = useMyInstanceApi();
const sftpApi = useSftpApi();

// 获取 token
const getToken = () => {
    const token = Session.get('token') || '';
    return token;
};

// WebSocket 接口地址
const getWebSocketUrl = (instanceId: number, terminal?: Terminal | null) => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // 优先使用环境变量配置的 WebSocket 地址，否则使用当前页面 host
    // - 开发环境通过 vite proxy（ws: true）：无需额外配置，直接使用当前 host（1080）
    // - 生产环境 nginx 代理：直接使用当前 host
    // - 本地直连后端（无代理）：设置 VITE_WS_URL=http://localhost:8080
    const wsUrl = import.meta.env.VITE_WS_URL;
    const host = wsUrl ? new URL(wsUrl).host : window.location.host;
    const token = getToken();
    const cols = terminal?.cols || 100;
    const rows = terminal?.rows || 30;
    return `${protocol}//${host}/api/instance/terminal?instanceId=${instanceId}&token=${encodeURIComponent(token)}&cols=${cols}&rows=${rows}`;
};

interface TerminalTab {
    instanceId: number;
    label: string;
    terminal: Terminal | null;
    fitAddon: FitAddon | null;
    socket: WebSocket | null;
    sessionId: string; // 后端下发的会话ID，页面卸载时用于通知后端关闭会话
    selectedKeyId: number | null;
    availableKeys: any[];
    showKeySelector: boolean;
    connecting: boolean;
    resizeHandler: (() => void) | null;
    status: string;
    statusType: 'success' | 'warning' | 'danger' | 'info';
    // SFTP 状态
    sftpVisible: boolean;
    sftpCurrentPath: string;
    sftpFileList: any[];
    sftpBreadcrumbs: string[];
    sftpLoading: boolean;
}

const state = reactive({
    activeTab: '',
    tabs: [] as TerminalTab[],
    showAddDialog: false,
    connecting: false,
    addForm: {
        instanceId: null as number | null,
        instanceName: '',
    },
    terminalMap: new Map<number, TerminalTab>(),
    hostList: [] as any[],
});

// 当前激活标签的引用
const activeTabRef = computed(() => {
    const activeId = parseInt(state.activeTab);
    return state.terminalMap.get(activeId);
});

// 用于模板绑定的激活标签状态
const activeTabState = reactive({
    showKeySelector: false,
    selectedKeyId: null as number | null,
    availableKeys: [] as any[],
    connecting: false,
    label: '',
});

// SFTP 面板状态（始终绑定到当前激活标签）
const sftpState = reactive({
    visible: true,
    loading: false,
    currentPath: '/',
    fileList: [] as any[],
    breadcrumbs: [''] as string[],
    showMkdirDialog: false,
    newDirName: '',
    showRenameDialog: false,
    newFileName: '',
    renameTarget: null as any,
});

// 文件传输进度状态
const transferProgress = reactive({
    visible: false,
    type: 'upload' as 'upload' | 'download',
    fileName: '',
    fileSize: 0,
    transferred: 0,
    percentage: 0,
    status: '' as '' | 'uploading' | 'downloading' | 'exception',
});

// 文件下载确认对话框状态
const downloadDialog = reactive({
    visible: false,
    fileName: '',
    fileSize: 0,
    row: null as any,
});

let abortController: AbortController | null = null;

// 后台上传任务
interface UploadTask {
    id: number;
    fileName: string;
    fileSize: number;
    transferred: number;
    percentage: number;
    status: 'uploading' | 'completed' | 'failed' | 'canceled';
    abortController: AbortController | null;
    errorMsg?: string;
}
let taskIdCounter = 0;
const uploadTasks = reactive<UploadTask[]>([]);
const showUploadTasksPopover = ref(false);
const taskButtonRef = ref<HTMLElement | null>(null);
const flyAnimating = ref(false);
const flyStyle = reactive({ left: '0px', top: '0px', show: false });

// 上传会话 ID，用于将 pendingBgSwitch 绑定到特定上传调用，避免并发上传互相干扰
let uploadSessionCounter = 0;
const currentUploadSession = ref(0);

const cancelTransfer = () => {
    if (abortController) {
        abortController.abort();
        abortController = null;
    }
    if (pendingBgSwitch.value) {
        const task = uploadTasks.find(t => t.id === pendingBgSwitch.value!.task.id);
        if (task && task.status === 'uploading') task.status = 'canceled';
        pendingBgSwitch.value = null;
    }
    transferProgress.visible = false;
    transferProgress.status = '';
};

const confirmTransfer = () => {
    transferProgress.visible = false;
    transferProgress.status = '';
};

// 待切换后台上传的任务（由 runInBackground 创建，上传函数在下一次进度回调时消费）
// sessionId 绑定到特定上传调用，防止并发上传时互相干扰
const pendingBgSwitch = ref<{ task: UploadTask; sessionId: number } | null>(null);

// 后台上传
const runInBackground = () => {
    if (!abortController || pendingBgSwitch.value) return;
    const task: UploadTask = {
        id: ++taskIdCounter,
        fileName: transferProgress.fileName,
        fileSize: transferProgress.fileSize,
        transferred: transferProgress.transferred,
        percentage: transferProgress.percentage,
        status: 'uploading',
        abortController: abortController,
    };
    uploadTasks.push(task);
    pendingBgSwitch.value = { task, sessionId: currentUploadSession.value };
    abortController = null; // 后台任务接管 AbortController 所有权
    triggerFlyAnimation();
    transferProgress.visible = false;
    transferProgress.status = '';
};

// 飞入动画
const triggerFlyAnimation = () => {
    const btnEl = taskButtonRef.value?.$el || taskButtonRef.value;
    if (!btnEl || typeof btnEl.getBoundingClientRect !== 'function') return;
    const btnRect = btnEl.getBoundingClientRect();
    const targetX = btnRect.left + btnRect.width / 2;
    const targetY = btnRect.top + btnRect.height / 2;
    const startX = window.innerWidth / 2;
    const startY = window.innerHeight / 2;

    // 起始位置：屏幕中央
    flyStyle.left = `${startX}px`;
    flyStyle.top = `${startY}px`;
    flyStyle.show = true;
    flyAnimating.value = true;

    // 强制重排后触发动画
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            flyStyle.left = `${targetX}px`;
            flyStyle.top = `${targetY}px`;
        });
    });

    setTimeout(() => {
        flyStyle.show = false;
        flyAnimating.value = false;
    }, 600);
};

// 移除后台上传任务
const removeUploadTask = (taskId: number) => {
    const idx = uploadTasks.findIndex(t => t.id === taskId);
    if (idx >= 0) {
        const task = uploadTasks[idx];
        if (task.abortController && task.status === 'uploading') {
            task.abortController.abort();
        }
        uploadTasks.splice(idx, 1);
    }
};

// 同步 activeTabState 到当前激活标签
const syncActiveTabState = () => {
    const tab = activeTabRef.value;
    if (tab) {
        activeTabState.showKeySelector = tab.showKeySelector;
        activeTabState.selectedKeyId = tab.selectedKeyId;
        activeTabState.availableKeys = tab.availableKeys;
        activeTabState.connecting = tab.connecting;
        activeTabState.label = tab.label;
        // 同步 SFTP 状态
        sftpState.visible = tab.sftpVisible;
        sftpState.currentPath = tab.sftpCurrentPath;
        sftpState.fileList = tab.sftpFileList;
        sftpState.breadcrumbs = tab.sftpBreadcrumbs;
        sftpState.loading = tab.sftpLoading;
    } else {
        activeTabState.showKeySelector = false;
        activeTabState.selectedKeyId = null;
        activeTabState.availableKeys = [];
        activeTabState.connecting = false;
        activeTabState.label = '';
    }
};

// 同步当前激活标签的变更
const syncBackToTab = (tab?: TerminalTab | null) => {
    const target = tab || activeTabRef.value;
    if (target) {
        target.showKeySelector = activeTabState.showKeySelector;
        target.selectedKeyId = activeTabState.selectedKeyId;
        target.availableKeys = activeTabState.availableKeys;
        target.connecting = activeTabState.connecting;
        // SFTP
        target.sftpVisible = sftpState.visible;
        target.sftpCurrentPath = sftpState.currentPath;
        target.sftpFileList = sftpState.fileList;
        target.sftpBreadcrumbs = sftpState.breadcrumbs;
        target.sftpLoading = sftpState.loading;
    }
};

// 监听标签切换，正确处理状态同步
watch(() => state.activeTab, (newTabId, oldTabId) => {
    // 1. 将当前 facade 状态保存到【旧】标签
    if (oldTabId) {
        const oldTab = state.terminalMap.get(parseInt(oldTabId));
        syncBackToTab(oldTab);
    }
    // 2. 加载新标签状态到 facade
    syncActiveTabState();
    // 3. 终端自适应 + resize
    nextTick(() => {
        setTimeout(() => {
            const tab = activeTabRef.value;
            if (tab?.fitAddon && tab.terminal) {
                tab.fitAddon.fit();
            }
            if (tab?.socket && tab.socket.readyState === WebSocket.OPEN && tab.terminal) {
                tab.socket.send(JSON.stringify({
                    type: 'resize',
                    cols: tab.terminal.cols,
                    rows: tab.terminal.rows,
                }));
            }
        }, 50);
    });
});

// 初始化页面
// 页面卸载（关闭标签页/刷新）时同步通知后端关闭会话。
// WebSocket 的 close 消息在直接关闭标签页时来不及发送，导致后端会话卡在"进行中"。
// fetch keepalive 会在页面卸载后继续把请求发出，Authorization 头仍然可用。
const notifySessionsClosedOnUnload = () => {
    const token = getToken();
    state.terminalMap.forEach((tab) => {
        if (!tab.sessionId) return;
        const apiBase = import.meta.env.VITE_API_URL || '';
        fetch(`${apiBase}/api/session-record/close-on-unload`, {
            method: 'POST',
            keepalive: true,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: token } : {}),
            },
            body: JSON.stringify({ sessionId: tab.sessionId }),
        }).catch(() => {
            // 页面卸载阶段忽略错误，后端还有幽灵会话巡检兜底
        });
    });
};

onMounted(async () => {
    await loadHostList();

    window.addEventListener('beforeunload', notifySessionsClosedOnUnload);
    window.addEventListener('pagehide', notifySessionsClosedOnUnload);

    // 监听 tagsView 关闭终端标签事件
    mittBus.on('onTerminalTabClose', (instanceId: number) => {
        removeTab(instanceId.toString());
    });

    // 检查 URL 参数中是否有 instanceId
    const instanceId = route.params.id as string;
    if (instanceId) {
        const id = parseInt(instanceId);
        try {
            const res = await instanceApi.getInstanceInfo(id);
            if (res && res.code === 200) {
                await addTerminalTab(id, res.data.name);
            }
        } catch (error) {
            // 获取主机信息失败
        }
    }
});

// 页面激活时（keep-alive 缓存后切回）
onActivated(() => {
    // 延迟执行，确保 DOM 从缓存恢复后尺寸已稳定
    setTimeout(() => {
        const activeTab = activeTabRef.value;
        // 只处理当前激活的标签
        if (activeTab?.fitAddon && activeTab.terminal) {
            try {
                activeTab.fitAddon.fit();
                activeTab.terminal.refresh(0, activeTab.terminal.rows - 1);
            } catch (e) {}
        }
        if (activeTab?.socket && activeTab.socket.readyState === WebSocket.OPEN && activeTab.terminal) {
            try {
                activeTab.socket.send(JSON.stringify({
                    type: 'resize',
                    cols: activeTab.terminal.cols,
                    rows: activeTab.terminal.rows,
                }));
            } catch (e) {}
        }
    }, 150);
});

// 页面失活时（keep-alive 缓存前切走）
onDeactivated(() => {
    // 关闭所有 el-dialog，防止 Teleported DOM 残留遮挡其他页面
    // Vue KeepAlive 不会自动清理 Teleport 到 body 的元素
    state.showAddDialog = false;
    state.tabs.forEach((tab) => {
        tab.showKeySelector = false;
    });
    activeTabState.showKeySelector = false;
    sftpState.showMkdirDialog = false;
    sftpState.showRenameDialog = false;
    downloadDialog.visible = false;
    transferProgress.visible = false;
});

// 添加终端标签
const addTerminalTab = async (instanceId: number, instanceName?: string) => {
    // 检查是否已存在
    const existingTab = state.terminalMap.get(instanceId);
    if (existingTab) {
        // 保存当前标签状态到旧标签，再切换（watcher 会自动处理状态加载）
        syncBackToTab();
        state.activeTab = instanceId.toString();
        return;
    }

    const tab: TerminalTab = {
        instanceId,
        label: instanceName || `主机 ${instanceId}`,
        terminal: null,
        fitAddon: null,
        socket: null,
        sessionId: '',
        selectedKeyId: null,
        availableKeys: [],
        showKeySelector: false,
        connecting: false,
        resizeHandler: null,
        status: '正在建立连接...',
        statusType: 'info',
        sftpVisible: true,
        sftpCurrentPath: '/',
        sftpFileList: [],
        sftpBreadcrumbs: [''],
        sftpLoading: false,
    };

    state.tabs.push(tab);
    state.terminalMap.set(instanceId, tab);
    syncBackToTab(); // 保存当前标签状态到旧标签
    state.activeTab = instanceId.toString(); // watcher 自动处理状态加载

    // 等待 DOM 更新后初始化终端
    await nextTick();
    await initTerminal(tab);
};

// 选择主机变化时
const onHostSelectChange = (val: number) => {
    const host = state.hostList.find((h: any) => h.id === val);
    if (host) {
        state.addForm.instanceName = host.name;
    }
};

// 加载主机列表
const loadHostList = async () => {
    try {
        const res = await myInstanceApi.getMyInstanceList({ pageNum: 1, pageSize: 9999 });
        if (res && res.code === 200) {
            state.hostList = res.data.data || [];
        }
    } catch (error) {
        // 加载失败
    }
};

// 添加连接
const addConnection = async () => {
    if (!state.addForm.instanceId) {
        ElMessage.warning('请选择主机');
        return;
    }

    state.connecting = true;
    try {
        const instanceId = state.addForm.instanceId;
        const instanceName = state.addForm.instanceName || `主机 ${instanceId}`;
        await addTerminalTab(instanceId, instanceName);
        state.showAddDialog = false;
        state.addForm.instanceId = null;
        state.addForm.instanceName = '';
    } catch (error: any) {
        // 添加连接失败
    } finally {
        state.connecting = false;
    }
};

// 连接 SSH
const connectSSH = async () => {
    const tab = activeTabRef.value;
    if (!tab || !activeTabState.selectedKeyId || !tab.socket) {
        return;
    }
    activeTabState.connecting = true;
    tab.connecting = true;
    tab.status = '正在建立连接...';
    tab.statusType = 'info';
    try {
        tab.socket.send(JSON.stringify({
            type: 'connect',
            keyId: activeTabState.selectedKeyId,
            cols: tab.terminal?.cols || 100,
            rows: tab.terminal?.rows || 30,
        }));
    } catch (error: any) {
        tab.status = `连接失败: ${error.message || '未知错误'}`;
        tab.statusType = 'danger';
        if (tab.availableKeys.length > 1) {
            activeTabState.showKeySelector = true;
            tab.showKeySelector = true;
        }
    } finally {
        activeTabState.connecting = false;
        tab.connecting = false;
    }
};

// 初始化终端
const initTerminal = async (tab: TerminalTab) => {
    const terminalElement = document.getElementById(`terminal-${tab.instanceId}`);
    if (!terminalElement) {
        throw new Error(`终端容器不存在: terminal-${tab.instanceId}`);
    }

    // 创建终端实例
    tab.terminal = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Consolas, "Courier New", monospace',
        theme: {
            background: '#1e1e1e',
            foreground: '#d4d4d4',
            cursor: '#ffffff',
        },
        rows: 30,
        cols: 100,
    });

    // 添加自适应插件
    tab.fitAddon = new FitAddon();
    tab.terminal.loadAddon(tab.fitAddon);

    // 挂载终端
    tab.terminal.open(terminalElement);

    // 建立 WebSocket 连接（先使用默认尺寸）
    const wsUrl = getWebSocketUrl(tab.instanceId, tab.terminal);
    tab.socket = new WebSocket(wsUrl);

    // 延迟 fit，确保 el-tabs DOM 完全渲染且尺寸正确
    setTimeout(() => {
        if (tab.fitAddon && tab.terminal) {
            tab.fitAddon.fit();
            if (tab.socket && tab.socket.readyState === WebSocket.OPEN) {
                tab.socket.send(JSON.stringify({
                    type: 'resize',
                    cols: tab.terminal.cols,
                    rows: tab.terminal.rows,
                }));
            }
        }
    }, 150);

    tab.socket.onopen = () => {
        tab.status = '等待连接...';
        tab.statusType = 'info';
        tab.terminal?.writeln('\x1b[32m正在建立连接...\x1b[0m');
    };

    tab.socket.onmessage = (event) => {
        try {
            const msg = JSON.parse(event.data);

            switch (msg.type) {
                case 'credentials':
                    // 收到凭证列表
                    tab.availableKeys = msg.payload?.keys || [];
                    activeTabState.availableKeys = tab.availableKeys;

                    if (tab.availableKeys.length === 0) {
                        tab.terminal?.writeln('\x1b[31m该主机没有可用的登录凭证\x1b[0m\r\n');
                        tab.status = '该主机没有可用的登录凭证';
                        tab.statusType = 'danger';
                    } else if (tab.availableKeys.length === 1) {
                        // 只有一个凭证，自动选择并连接
                        tab.selectedKeyId = tab.availableKeys[0].id;
                        activeTabState.selectedKeyId = tab.selectedKeyId;
                        sendConnectMessage(tab);
                    } else {
                        // 多个凭证，显示选择对话框
                        tab.showKeySelector = true;
                        activeTabState.showKeySelector = true;
                        tab.selectedKeyId = tab.availableKeys[0].id;
                        activeTabState.selectedKeyId = tab.selectedKeyId;
                        tab.status = '请选择登录凭证';
                        tab.statusType = 'info';
                    }
                    break;

                case 'success':
                    // 连接成功
                    tab.status = '已连接';
                    tab.statusType = 'success';
                    tab.showKeySelector = false;
                    activeTabState.showKeySelector = false;
                    // 保存后端下发的会话ID，供页面卸载时通知后端关闭（防止幽灵会话）
                    if (msg.sessionId) {
                        tab.sessionId = msg.sessionId;
                    }
                    tab.terminal?.writeln('\x1b[32m' + msg.data + '\x1b[0m\r\n');
                    // 发送终端尺寸给后端
                    if (tab.socket && tab.terminal) {
                        tab.socket.send(JSON.stringify({
                            type: 'resize',
                            cols: tab.terminal.cols,
                            rows: tab.terminal.rows,
                        }));
                    }
                    // 后端单凭证直连时不会发 credentials 消息，从 success 中获取 keyId
                    if (msg.keyId && !tab.selectedKeyId) {
                        tab.selectedKeyId = msg.keyId;
                        activeTabState.selectedKeyId = msg.keyId;
                    }
                    // SSH 连接成功后，自动加载 SFTP home 目录
                    if (tab.selectedKeyId) {
                        loadSftpFileList(tab, '');
                    }
                    break;

                case 'data':
                    // 终端输出
                    tab.terminal?.write(msg.data);
                    break;

                case 'blocked':
                    tab.terminal?.write(msg.data);
                    break;

                case 'terminated':
                    tab.status = '会话已终止';
                    tab.statusType = 'danger';
                    tab.terminal?.writeln('\x1b[31m' + msg.data + '\x1b[0m');
                    break;

                case 'error':
                    tab.status = '错误';
                    tab.statusType = 'danger';
                    tab.terminal?.writeln('\x1b[31m' + msg.data + '\x1b[0m\r\n');
                    if (tab.availableKeys.length > 1) {
                        tab.showKeySelector = true;
                        activeTabState.showKeySelector = true;
                    }
                    break;

                default:
                    // 其他消息类型，直接写入终端
                    if (msg.data) {
                        tab.terminal?.write(msg.data);
                    }
            }
        } catch (e) {
            // 如果解析失败，可能是直接的终端输出
            tab.terminal?.write(event.data);
        }
    };

    tab.socket.onerror = (error) => {
        tab.terminal?.writeln('\x1b[31m连接发生错误\x1b[0m\r\n');
        tab.status = '连接错误';
        tab.statusType = 'danger';
    };

    tab.socket.onclose = () => {
        tab.terminal?.writeln('\x1b[33m连接已断开\x1b[0m\r\n');
        tab.status = '连接已断开';
        tab.statusType = 'warning';
    };

    // 监听终端输入
    tab.terminal.onData((data) => {
        if (tab.socket && tab.socket.readyState === WebSocket.OPEN) {
            tab.socket.send(JSON.stringify({
                type: 'data',
                data: data,
            }));
        }
    });

    // 监听窗口大小变化
    tab.resizeHandler = () => handleResize(tab);
    window.addEventListener('resize', tab.resizeHandler);
};

// 发送连接消息
const sendConnectMessage = (tab: TerminalTab) => {
    if (tab.socket && tab.selectedKeyId) {
        tab.socket.send(JSON.stringify({
            type: 'connect',
            keyId: tab.selectedKeyId,
            cols: tab.terminal?.cols || 100,
            rows: tab.terminal?.rows || 30,
        }));
    }
};

// 处理窗口大小变化
const handleResize = (tab: TerminalTab) => {
    // 只处理当前激活的标签，非激活标签的 DOM 可能被隐藏（display: none）
    if (state.activeTab !== tab.instanceId.toString()) return;
    if (tab.fitAddon && tab.terminal) {
        tab.fitAddon.fit();
    }
    if (tab.socket && tab.socket.readyState === WebSocket.OPEN && tab.terminal) {
        tab.socket.send(JSON.stringify({
            type: 'resize',
            cols: tab.terminal.cols,
            rows: tab.terminal.rows,
        }));
    }
};

// 移除标签
const removeTab = (targetName: string) => {
    const targetInstanceId = parseInt(targetName);
    const tabs = state.tabs;
    const targetTab = state.terminalMap.get(targetInstanceId);

    if (targetTab) {
        // 关闭 WebSocket 连接
        if (targetTab.socket) {
            try {
                targetTab.socket.send(JSON.stringify({ type: 'close' }));
            } catch (error) {
                // 连接可能已关闭
            }
            try {
                targetTab.socket.close();
            } catch (error) {
                // 关闭 WebSocket 失败
            }
        }

        // 销毁终端
        if (targetTab.terminal) {
            try {
                targetTab.terminal.dispose();
            } catch (error) {
                // 已经销毁过
            }
        }

        // 移除窗口大小监听
        if (targetTab.resizeHandler) {
            window.removeEventListener('resize', targetTab.resizeHandler);
        }
    }

    // 从 Map 中移除
    state.terminalMap.delete(targetInstanceId);

    // 从数组中移除
    state.tabs = tabs.filter(tab => tab.instanceId !== targetInstanceId);

    // 如果删除的是当前激活的标签，切换到最后一个标签
    if (state.activeTab === targetName && state.tabs.length > 0) {
        state.activeTab = state.tabs[state.tabs.length - 1].instanceId.toString();
    } else if (state.tabs.length === 0) {
        state.activeTab = '';
    }
};

// 关闭整个页面
const closePage = () => {
    // 关闭所有连接
    state.terminalMap.forEach((tab) => {
        if (tab.socket) {
            try {
                tab.socket.send(JSON.stringify({ type: 'close' }));
            } catch (error) {
                // 连接可能已关闭
            }
            try {
                tab.socket.close();
            } catch (error) {
                // 关闭 WebSocket 失败
            }
        }
        if (tab.terminal) {
            try {
                tab.terminal.dispose();
            } catch (error) {
                // 已经销毁过
            }
        }
        if (tab.resizeHandler) {
            window.removeEventListener('resize', tab.resizeHandler);
        }
    });
    state.terminalMap.clear();
    state.tabs = [];

    // 返回首页
    router.push('/home');
};

// 组件卸载时清理
onBeforeUnmount(() => {
    mittBus.off('onTerminalTabClose');
    window.removeEventListener('beforeunload', notifySessionsClosedOnUnload);
    window.removeEventListener('pagehide', notifySessionsClosedOnUnload);
    // 关闭所有连接
    state.terminalMap.forEach((tab) => {
        if (tab.socket) {
            try {
                tab.socket.send(JSON.stringify({ type: 'close' }));
            } catch (error) {
                // 连接可能已关闭
            }
            try {
                tab.socket.close();
            } catch (error) {
                // 关闭 WebSocket 失败
            }
        }
        if (tab.terminal) {
            try {
                tab.terminal.dispose();
            } catch (error) {
                // 已经销毁过
            }
        }
        if (tab.resizeHandler) {
            window.removeEventListener('resize', tab.resizeHandler);
        }
    });
    state.terminalMap.clear();
    state.tabs = [];
});

// ========== SFTP 相关方法 ==========

const toggleSftp = () => {
    sftpState.visible = !sftpState.visible;
    syncBackToTab();
    // 切换后触发终端自适应
    setTimeout(() => {
        const tab = activeTabRef.value;
        if (tab?.fitAddon) {
            tab.fitAddon.fit();
        }
        if (tab?.socket && tab.socket.readyState === WebSocket.OPEN && tab.terminal) {
            tab.socket.send(JSON.stringify({
                type: 'resize',
                cols: tab.terminal.cols,
                rows: tab.terminal.rows,
            }));
        }
    }, 350);
};

const loadSftpFileList = async (tab: TerminalTab | null, path: string) => {
    if (!tab || !tab.selectedKeyId) return;
    sftpState.loading = true;
    tab.sftpLoading = true;
    try {
        const res = await sftpApi.listFiles({
            instanceId: tab.instanceId,
            keyId: tab.selectedKeyId,
            path: path,
        });
        sftpState.currentPath = res.data?.path || path;
        tab.sftpCurrentPath = sftpState.currentPath;
        sftpState.fileList = res.data?.files || [];
        tab.sftpFileList = sftpState.fileList;
        sftpState.fileList.sort((a: any, b: any) => {
            if (a.isDir === b.isDir) {
                return a.name.localeCompare(b.name);
            }
            return a.isDir ? -1 : 1;
        });
        updateBreadcrumbs(sftpState.currentPath);
        tab.sftpBreadcrumbs = sftpState.breadcrumbs;
    } catch (error: any) {
        ElMessage.error(error.message || '加载文件列表失败');
    } finally {
        sftpState.loading = false;
        tab.sftpLoading = false;
    }
};

const updateBreadcrumbs = (path: string) => {
    if (path === '/') {
        sftpState.breadcrumbs = [''];
    } else {
        const parts = path.split('/').filter(Boolean);
        sftpState.breadcrumbs = ['', ...parts];
    }
};

const jumpToBreadcrumb = (index: number) => {
    if (index === sftpState.breadcrumbs.length - 1) return;
    const tab = activeTabRef.value;
    if (!tab) return;
    if (index === 0) {
        loadSftpFileList(tab, '/');
    } else {
        const path = '/' + sftpState.breadcrumbs.slice(1, index + 1).join('/');
        loadSftpFileList(tab, path);
    }
};

const goBack = () => {
    if (sftpState.currentPath === '/') return;
    const tab = activeTabRef.value;
    if (!tab) return;
    const parentPath = sftpState.currentPath.substring(0, sftpState.currentPath.lastIndexOf('/'));
    loadSftpFileList(tab, parentPath || '/');
};

const refreshSftp = () => {
    const tab = activeTabRef.value;
    if (!tab) return;
    loadSftpFileList(tab, sftpState.currentPath);
};

const enterDirectory = (row: any) => {
    const tab = activeTabRef.value;
    if (!tab) return;
    const newPath = sftpState.currentPath === '/' ? `/${row.name}` : `${sftpState.currentPath}/${row.name}`;
    loadSftpFileList(tab, newPath);
};

const formatSize = (size: number) => {
    if (size < 1024) return size + ' B';
    if (size < 1024 * 1024) return (size / 1024).toFixed(2) + ' KB';
    if (size < 1024 * 1024 * 1024) return (size / 1024 / 1024).toFixed(2) + ' MB';
    return (size / 1024 / 1024 / 1024).toFixed(2) + ' GB';
};

const showDownloadConfirm = (row: any) => {
    downloadDialog.fileName = row.name;
    downloadDialog.fileSize = row.size || 0;
    downloadDialog.row = row;
    downloadDialog.visible = true;
};

const doDownloadFile = () => {
    if (downloadDialog.row) {
        downloadFile(downloadDialog.row);
    }
    downloadDialog.visible = false;
};

const downloadFile = async (row: any) => {
    const tab = activeTabRef.value;
    if (!tab || !tab.selectedKeyId) return;

    let writableStream: any = null;
    let useFilePicker = false;

    // 优先使用文件系统访问 API 弹出另存为窗口
    if ('showSaveFilePicker' in window) {
        try {
            const handle = await (window as any).showSaveFilePicker({
                suggestedName: row.name,
            });
            writableStream = await handle.createWritable();
            useFilePicker = true;
        } catch (err: any) {
            if (err.name === 'AbortError') {
                return;
            }
            ElMessage.error(err.message || '打开保存对话框失败');
            return;
        }
    }

    // 初始化进度状态
    transferProgress.visible = true;
    transferProgress.type = 'download';
    transferProgress.fileName = row.name;
    transferProgress.fileSize = row.size || 0;
    transferProgress.transferred = 0;
    transferProgress.percentage = 0;
    transferProgress.status = 'downloading';

    abortController = new AbortController();
    const remotePath = sftpState.currentPath === '/' ? `/${row.name}` : `${sftpState.currentPath}/${row.name}`;

    try {
        if (useFilePicker && writableStream) {
            // 流式写入本地文件
            const fileWritable = {
                write: async (chunk: Uint8Array) => {
                    await writableStream.write(chunk);
                },
                close: async () => {
                    await writableStream.close();
                },
            };
            await sftpApi.downloadStream(
                {
                    instanceId: tab.instanceId,
                    keyId: tab.selectedKeyId,
                    remotePath: remotePath,
                    fileSize: row.size || 0,
                },
                fileWritable,
                (received, total) => {
                    transferProgress.transferred = received;
                    transferProgress.percentage = total > 0 ? Math.round((received * 100) / total) : 0;
                },
                abortController.signal
            );
        } else {
            // 浏览器不支持 showSaveFilePicker，使用 blob 收集后自动下载
            const chunks: Uint8Array[] = [];
            const blobWritable = {
                write: async (chunk: Uint8Array) => {
                    chunks.push(chunk);
                },
                close: async () => {
                    return new Blob(chunks);
                },
            };
            const blob = await sftpApi.downloadStream(
                {
                    instanceId: tab.instanceId,
                    keyId: tab.selectedKeyId,
                    remotePath: remotePath,
                    fileSize: row.size || 0,
                },
                blobWritable,
                (received, total) => {
                    transferProgress.transferred = received;
                    transferProgress.percentage = total > 0 ? Math.round((received * 100) / total) : 0;
                },
                abortController.signal
            );
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = row.name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        }
        transferProgress.status = '';
        ElMessage.success('下载成功');
    } catch (error: any) {
        if (error.name === 'AbortError') {
            ElMessage.info('下载已取消');
            transferProgress.visible = false;
            transferProgress.status = '';
        } else {
            transferProgress.status = 'exception';
            ElMessage.error(error.message || '下载失败');
        }
        // 如果使用了文件系统访问 API 且出错了，尝试中止写入
        if (useFilePicker && writableStream) {
            try {
                await writableStream.abort();
            } catch (e) {
                // 忽略中止错误
            }
        }
    } finally {
        abortController = null;
    }
};

const removeFile = async (row: any) => {
    const tab = activeTabRef.value;
    if (!tab || !tab.selectedKeyId) return;
    try {
        await ElMessageBox.confirm(
            `确定要删除 ${row.isDir ? '文件夹' : '文件'} "${row.name}" 吗？`,
            '确认删除',
            { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
        );
    } catch { return; }
    sftpState.loading = true;
    tab.sftpLoading = true;
    try {
        const remotePath = sftpState.currentPath === '/' ? `/${row.name}` : `${sftpState.currentPath}/${row.name}`;
        await sftpApi.removeFile({
            instanceId: tab.instanceId,
            keyId: tab.selectedKeyId,
            remotePath: remotePath,
            isDir: row.isDir,
        });
        ElMessage.success('删除成功');
        await refreshSftp();
    } catch (error: any) {
        ElMessage.error(error.message || '删除失败');
    } finally {
        sftpState.loading = false;
        tab.sftpLoading = false;
    }
};

const showMkdirDialog = () => {
    sftpState.newDirName = '';
    sftpState.showMkdirDialog = true;
};

const doMkdir = async () => {
    const tab = activeTabRef.value;
    if (!tab || !tab.selectedKeyId || !sftpState.newDirName.trim()) {
        ElMessage.warning('请输入文件夹名称');
        return;
    }
    sftpState.loading = true;
    tab.sftpLoading = true;
    try {
        const remotePath = sftpState.currentPath === '/' ? `/${sftpState.newDirName}` : `${sftpState.currentPath}/${sftpState.newDirName}`;
        await sftpApi.mkdir({
            instanceId: tab.instanceId,
            keyId: tab.selectedKeyId,
            remotePath: remotePath,
        });
        ElMessage.success('创建成功');
        sftpState.showMkdirDialog = false;
        await refreshSftp();
    } catch (error: any) {
        ElMessage.error(error.message || '创建失败');
    } finally {
        sftpState.loading = false;
        tab.sftpLoading = false;
    }
};

const showRenameDialog = (row?: any) => {
    if (row) {
        sftpState.renameTarget = row;
        sftpState.newFileName = row.name;
    } else {
        sftpState.newFileName = '';
    }
    sftpState.showRenameDialog = true;
};

const doRename = async () => {
    const tab = activeTabRef.value;
    if (!tab || !tab.selectedKeyId || !sftpState.newFileName.trim() || !sftpState.renameTarget) {
        ElMessage.warning('请输入新名称');
        return;
    }
    sftpState.loading = true;
    tab.sftpLoading = true;
    try {
        const oldPath = sftpState.currentPath === '/' ? `/${sftpState.renameTarget.name}` : `${sftpState.currentPath}/${sftpState.renameTarget.name}`;
        const newPath = sftpState.currentPath === '/' ? `/${sftpState.newFileName}` : `${sftpState.currentPath}/${sftpState.newFileName}`;
        await sftpApi.renameFile({
            instanceId: tab.instanceId,
            keyId: tab.selectedKeyId,
            oldPath: oldPath,
            newPath: newPath,
        });
        ElMessage.success('重命名成功');
        sftpState.showRenameDialog = false;
        await refreshSftp();
    } catch (error: any) {
        ElMessage.error(error.message || '重命名失败');
    } finally {
        sftpState.loading = false;
        tab.sftpLoading = false;
    }
};

const CHUNK_SIZE = 2 * 1024 * 1024; // 2MB

const handleUploadChange = async (uploadFile: any) => {
    const tab = activeTabRef.value;
    if (!tab || !tab.selectedKeyId) return;
    const file = uploadFile.raw;
    if (!file) return;

    // 小文件直接走原逻辑
    if (file.size <= CHUNK_SIZE) {
        await uploadSingleFile(file, tab.instanceId, tab.selectedKeyId);
        return;
    }

    // 大文件切片上传
    await uploadChunkedFile(file, tab.instanceId, tab.selectedKeyId);
};

const uploadSingleFile = async (file: File, instanceId: number, keyId: number) => {
    // 分配唯一上传会话 ID，防止并发上传时互相干扰
    const mySessionId = ++uploadSessionCounter;
    currentUploadSession.value = mySessionId;

    // 始终以前台模式启动
    transferProgress.visible = true;
    transferProgress.type = 'upload';
    transferProgress.fileName = file.name;
    transferProgress.fileSize = file.size || 0;
    transferProgress.transferred = 0;
    transferProgress.percentage = 0;
    transferProgress.status = 'uploading';

    // 当前上传专属的后台任务 ID，在 runInBackground 触发后由 updateProgress 消费
    // 用 ID 通过 uploadTasks (reactive) 查找，确保修改能被 Vue 3 响应式系统跟踪
    let myBgTaskId: number | null = null;

    const updateProgress = (loaded: number, total: number) => {
        // 只消费属于当前上传会话的 pendingBgSwitch
        if (pendingBgSwitch.value && pendingBgSwitch.value.sessionId === mySessionId && myBgTaskId === null) {
            myBgTaskId = pendingBgSwitch.value.task.id;
            pendingBgSwitch.value = null;
        }
        const bgTask = myBgTaskId !== null ? uploadTasks.find(t => t.id === myBgTaskId) : undefined;
        if (bgTask) {
            bgTask.transferred = loaded;
            bgTask.percentage = total > 0 ? Math.round((loaded * 100) / total) : 0;
        } else {
            transferProgress.transferred = loaded;
            transferProgress.percentage = total > 0 ? Math.round((loaded * 100) / total) : 0;
        }
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('instanceId', String(instanceId));
    formData.append('keyId', String(keyId));
    formData.append('remotePath', sftpState.currentPath);

    abortController = new AbortController();
    try {
        await sftpApi.uploadFile(
            formData,
            (progressEvent: any) => {
                const loaded = progressEvent.loaded || 0;
                const total = progressEvent.total || file.size || 0;
                updateProgress(loaded, total);
            },
            abortController.signal
        );
        const bgTask = myBgTaskId !== null ? uploadTasks.find(t => t.id === myBgTaskId) : undefined;
        if (bgTask) {
            bgTask.status = 'completed';
            bgTask.percentage = 100;
            ElMessage.success(`后台上传完成: ${file.name}`);
        } else {
            transferProgress.status = '';
            ElMessage.success('上传成功');
        }
        await refreshSftp();
    } catch (error: any) {
        const bgTask = myBgTaskId !== null ? uploadTasks.find(t => t.id === myBgTaskId) : undefined;
        if (error.name === 'AbortError' || error.message === 'canceled') {
            if (bgTask) {
                if (bgTask.status === 'uploading') bgTask.status = 'canceled';
            } else {
                ElMessage.info('上传已取消');
                transferProgress.visible = false;
                transferProgress.status = '';
            }
        } else {
            if (bgTask) {
                bgTask.status = 'failed';
                bgTask.errorMsg = error.message || '上传失败';
            } else {
                transferProgress.status = 'exception';
                ElMessage.error(error.message || '上传失败');
            }
        }
    } finally {
        abortController = null;
    }
};

const uploadChunkedFile = async (file: File, instanceId: number, keyId: number) => {
    // 分配唯一上传会话 ID，防止并发上传时互相干扰
    const mySessionId = ++uploadSessionCounter;
    currentUploadSession.value = mySessionId;

    const chunkTotal = Math.ceil(file.size / CHUNK_SIZE);

    // 查询已上传进度
    let uploadedSize = 0;
    try {
        const checkRes = await sftpApi.uploadCheck({
            instanceId,
            keyId,
            remotePath: sftpState.currentPath,
            fileName: file.name,
        });
        uploadedSize = checkRes.data?.uploadedSize || 0;
    } catch (e: any) {
        // 查询失败继续从 0 开始
    }

    const startChunk = Math.floor(uploadedSize / CHUNK_SIZE);

    // 当前上传专属的后台任务 ID
    let myBgTaskId: number | null = null;

    const updateProgress = (loaded: number, total: number) => {
        // 只消费属于当前上传会话的 pendingBgSwitch
        if (pendingBgSwitch.value && pendingBgSwitch.value.sessionId === mySessionId && myBgTaskId === null) {
            myBgTaskId = pendingBgSwitch.value.task.id;
            pendingBgSwitch.value = null;
        }
        const bgTask = myBgTaskId !== null ? uploadTasks.find(t => t.id === myBgTaskId) : undefined;
        if (bgTask) {
            bgTask.transferred = loaded;
            bgTask.percentage = total > 0 ? Math.round((loaded * 100) / total) : 0;
        } else {
            transferProgress.transferred = loaded;
            transferProgress.percentage = total > 0 ? Math.round((loaded * 100) / total) : 0;
        }
    };

    // 始终以前台模式初始化进度
    transferProgress.visible = true;
    transferProgress.type = 'upload';
    transferProgress.fileName = file.name;
    transferProgress.fileSize = file.size || 0;
    transferProgress.transferred = uploadedSize;
    transferProgress.percentage = file.size > 0 ? Math.round((uploadedSize * 100) / file.size) : 0;
    transferProgress.status = 'uploading';

    abortController = new AbortController();
    // 保存本地引用 — runInBackground() 会将模块级 abortController 置 null，
    // 但分片上传的 for 循环仍需检查是否被取消
    const localAbort = abortController;

    try {
        for (let i = startChunk; i < chunkTotal; i++) {
            if (localAbort.signal.aborted) {
                throw new Error('canceled');
            }

            const start = i * CHUNK_SIZE;
            const end = Math.min(start + CHUNK_SIZE, file.size);
            const chunk = file.slice(start, end);

            const formData = new FormData();
            formData.append('file', chunk, file.name);
            formData.append('instanceId', String(instanceId));
            formData.append('keyId', String(keyId));
            formData.append('remotePath', sftpState.currentPath);
            formData.append('chunkIndex', String(i));
            formData.append('chunkTotal', String(chunkTotal));
            formData.append('fileSize', String(file.size));
            formData.append('fileName', file.name);

            // 每片重试 3 次
            let lastError: any = null;
            let success = false;
            for (let retry = 0; retry < 3; retry++) {
                if (localAbort.signal.aborted) {
                    throw new Error('canceled');
                }
                try {
                    await sftpApi.uploadChunk(formData);
                    success = true;
                    break;
                } catch (err: any) {
                    lastError = err;
                    if (err.message === 'canceled') throw err;
                    await new Promise((r) => setTimeout(r, 500 * (retry + 1)));
                }
            }
            if (!success) {
                throw lastError || new Error('分片上传失败');
            }

            updateProgress(end, file.size);
        }

        const bgTask = myBgTaskId !== null ? uploadTasks.find(t => t.id === myBgTaskId) : undefined;
        if (bgTask) {
            bgTask.status = 'completed';
            bgTask.percentage = 100;
            ElMessage.success(`后台上传完成: ${file.name}`);
        } else {
            transferProgress.status = '';
            ElMessage.success('上传成功');
        }
        await refreshSftp();
    } catch (error: any) {
        const bgTask = myBgTaskId !== null ? uploadTasks.find(t => t.id === myBgTaskId) : undefined;
        if (error.name === 'AbortError' || error.message === 'canceled') {
            if (bgTask) {
                if (bgTask.status === 'uploading') bgTask.status = 'canceled';
            } else {
                ElMessage.info('上传已取消');
                transferProgress.visible = false;
                transferProgress.status = '';
            }
        } else {
            if (bgTask) {
                bgTask.status = 'failed';
                bgTask.errorMsg = error.message || '上传失败';
            } else {
                transferProgress.status = 'exception';
                ElMessage.error(error.message || '上传失败');
            }
        }
    } finally {
        abortController = null;
    }
};
</script>

<style scoped lang="scss">
.terminal-page {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    flex-direction: column;
    background-color: #000;
    overflow: hidden;
}

.terminal-main {
    flex: 1;
    display: flex;
    flex-direction: row;
    min-height: 0;
    position: relative;
    overflow: hidden;
}

.terminal-tabs {
    flex: 1;
    min-height: 0;
    min-width: 0;
    background-color: #1e1e1e;
    display: flex;
    flex-direction: column;

    :deep(.el-tabs) {
        display: flex;
        flex-direction: column;
        height: 100%;
    }

    :deep(.el-tabs__content) {
        flex: 1;
        overflow: hidden;
    }

    :deep(.el-tab-pane) {
        height: 100%;
    }

    :deep(.el-tabs__header) {
        margin: 0;
        background-color: #2d2d2d;
    }

    :deep(.el-tabs__nav) {
        border: none;
    }

    :deep(.el-tabs__item) {
        background-color: #1e1e1e;
        color: #d4d4d4;
        border: 1px solid #3e3e3e;
        border-bottom: none;
        margin-right: 4px;

        &.is-active {
            background-color: #000;
            border-bottom: 1px solid #000;
        }

        &:hover {
            background-color: #2d2d2d;
        }
    }

    :deep(.el-icon-close) {
        color: #d4d4d4;

        &:hover {
            color: var(--og-accent);
        }
    }
}

.terminal-actions {
    position: absolute;
    top: 10px;
    right: 20px;
    z-index: 1000;
    display: flex;
    gap: 10px;
}

.terminal-container {
    width: 100%;
    height: 100%;
    background-color: #000;
    overflow: hidden;

    :deep(.xterm) {
        height: 100%;
    }
}

:deep(.el-empty) {
    background-color: #1e1e1e;
    color: #d4d4d4;
    padding: 100px 0;
}

// ===== SFTP 抽屉面板 =====
.sftp-wrapper {
    position: relative;
    display: flex;
    flex-shrink: 0;
    transition: width 0.3s ease, min-width 0.3s ease;

    &:not(.collapsed) {
        width: 420px;
        min-width: 420px;
    }

    &.collapsed {
        width: 0;
        min-width: 0;
    }
}

.sftp-toggle {
    position: absolute;
    left: -28px;
    top: 50%;
    transform: translateY(-50%);
    width: 28px;
    height: 64px;
    background: var(--og-accent);
    color: #fff;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: 4px 0 0 4px;
    cursor: pointer;
    z-index: 200;
    gap: 4px;
    transition: background 0.2s;

    &:hover {
        background: #66b1ff;
    }

    .toggle-text {
        font-size: 10px;
        writing-mode: vertical-lr;
        letter-spacing: 2px;
    }
}

.sftp-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    background: #ffffff;
    border-left: 1px solid #dcdfe6;
    overflow: hidden;
}

.sftp-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 10px;
    overflow: hidden;
    min-width: 0;
}

.sftp-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid #ebeef5;

    .sftp-title {
        font-size: 14px;
        font-weight: 600;
        color: #303133;
    }

    .sftp-host {
        font-size: 12px;
        color: #909399;
        max-width: 120px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}

.sftp-toolbar {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 8px;
}

.upload-inline {
    display: inline-block;
}

.sftp-breadcrumb {
    margin-bottom: 8px;
    padding: 6px 8px;
    background: #f5f7fa;
    border-radius: 4px;
    font-size: 12px;

    :deep(.el-breadcrumb__item) {
        cursor: pointer;

        &.clickable .el-breadcrumb__inner {
            color: var(--og-accent);

            &:hover {
                text-decoration: underline;
            }
        }
    }
}

.sftp-table {
    flex: 1;
    min-width: 0;

    :deep(.el-table__body-wrapper) {
        overflow-y: auto;
    }

    :deep(.el-table__body-wrapper), :deep(.el-table__header-wrapper) {
        overflow-x: hidden;
    }
}

.file-name-cell {
    display: flex;
    align-items: center;
    gap: 6px;

    &.folder-link {
        cursor: pointer;
        color: var(--og-accent);

        &:hover {
            text-decoration: underline;
        }
    }
}

.file-icon {
    color: var(--og-accent);
    flex-shrink: 0;
}

.action-icon {
    cursor: pointer;
    margin-right: 8px;
    color: var(--og-accent);
    transition: color 0.2s;

    &:hover {
        color: #66b1ff;
    }

    &.action-delete {
        color: #f56c6c;

        &:hover {
            color: #f89898;
        }
    }
}

.sftp-status {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 0;
    margin-top: 6px;
    border-top: 1px solid #ebeef5;
    font-size: 12px;
    color: #909399;

    .sftp-path {
        max-width: 60%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
}

// ===== 下载确认对话框样式 =====
.download-confirm {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 10px 0;

    .download-icon {
        color: var(--og-accent);
        flex-shrink: 0;
    }

    .download-info {
        flex: 1;
        min-width: 0;

        .download-filename {
            font-size: 14px;
            color: #303133;
            font-weight: 500;
            margin: 0 0 6px 0;
            word-break: break-all;
        }

        .download-filesize {
            font-size: 12px;
            color: #909399;
            margin: 0;
        }
    }
}

// ===== 文件传输进度样式 =====
.transfer-progress {
    padding: 10px 0;

    .transfer-file-info {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;

        .file-type-icon {
            color: var(--og-accent);
            flex-shrink: 0;
        }

        .file-name {
            font-size: 14px;
            color: #303133;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    }

    .transfer-stats {
        display: flex;
        justify-content: space-between;
        margin-top: 8px;
        font-size: 12px;
        color: #606266;
    }

    .transfer-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 16px;
        gap: 8px;

        .bg-btn {
            margin-right: auto;
        }
    }
}

// ===== 后台上传任务弹窗 =====
.upload-tasks-popover {
    .tasks-header {
        font-size: 14px;
        font-weight: 600;
        color: #303133;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid #ebeef5;
    }

    .tasks-list {
        max-height: 360px;
        overflow-y: auto;
    }

    .task-item {
        padding: 12px 0;
        border-bottom: 1px solid #f2f2f2;

        &:last-child {
            border-bottom: none;
            padding-bottom: 0;
        }
    }

    .task-info {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 6px;

        .task-name {
            flex: 1;
            min-width: 0;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            font-size: 13px;
            color: #303133;
        }

        .task-remove {
            color: #c0c4cc;
            cursor: pointer;
            flex-shrink: 0;

            &:hover {
                color: #f56c6c;
            }
        }
    }

    .task-stats {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 4px;
        font-size: 12px;
        color: #909399;

        .task-error {
            color: #f56c6c;
            max-width: 200px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    }
}

// ===== 飞入动画 =====
.fly-dot {
    position: fixed;
    width: 12px;
    height: 12px;
    background: var(--og-accent);
    border-radius: 50%;
    pointer-events: none;
    z-index: 9999;
    transform: translate(-50%, -50%);
    transition: transform var(--og-duration-enter) var(--og-ease), opacity var(--og-duration-enter) var(--og-ease);
    box-shadow: none;

    &.animate-in {
        transform: translate(-50%, -50%) scale(3);
        opacity: 0.3;
    }
}

// ===== 凭证选择对话框样式 =====
:deep(.key-selector-dialog) {
    .el-dialog__body {
        padding: 20px;
    }
}

.key-list {
    max-height: 400px;
    overflow-y: auto;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 16px;
}

.key-card {
    border: 2px solid #e4e7ed;
    border-radius: 8px;
    padding: 16px;
    cursor: pointer;
    transition: color var(--og-duration-base) var(--og-ease), background-color var(--og-duration-base) var(--og-ease), border-color var(--og-duration-base) var(--og-ease), opacity var(--og-duration-base) var(--og-ease), transform var(--og-duration-base) var(--og-ease);
    background: #ffffff;
    position: relative;

    &:hover {
        border-color: var(--og-accent);
        background: var(--og-ink-100);
    }

    &.active {
        border-color: var(--og-accent);
        background: var(--og-accent-soft);
        box-shadow: inset 0 0 0 1px var(--og-accent);
    }

    .key-header {
        display: flex;
        align-items: center;
        margin-bottom: 12px;
        gap: 12px;
    }

    .key-icon {
        width: 40px;
        height: 40px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: color var(--og-duration-base) var(--og-ease), background-color var(--og-duration-base) var(--og-ease), border-color var(--og-duration-base) var(--og-ease), opacity var(--og-duration-base) var(--og-ease), transform var(--og-duration-base) var(--og-ease);
        background: #f5f7fa;

        .el-icon {
            font-size: 20px;
            color: #909399;
        }
    }

    &.active .key-icon {
        background: #e6f7ff;

        .el-icon {
            color: var(--og-accent);
        }
    }

    .key-title {
        flex: 1;
        font-size: 15px;
        font-weight: 600;
        color: #303133;
        line-height: 1.4;
    }

    .key-details {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .detail-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 13px;
    }

    .detail-label {
        color: #909399;
    }

    .detail-value {
        color: #606266;
        font-weight: 500;
    }
}
</style>
