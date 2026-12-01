import request from '/@/utils/request';

export function useDatabaseApi() {
    return {
        // 数据库实例
        getInstancePage: (data: object) => {
            return request({ url: '/api/database/instance/page', method: 'post', data });
        },
        addInstance: (data: object) => {
            return request({ url: '/api/database/instance/add', method: 'post', data });
        },
        updateInstance: (data: object) => {
            return request({ url: '/api/database/instance/edit', method: 'post', data });
        },
        deleteInstance: (data: object) => {
            return request({ url: '/api/database/instance/delete', method: 'post', data });
        },
        toggleInstance: (data: object) => {
            return request({ url: '/api/database/instance/toggle', method: 'post', data });
        },
        testInstance: (data: object) => {
            return request({ url: '/api/database/instance/test', method: 'post', data });
        },
        getInstanceOptions: () => {
            return request({ url: '/api/database/instance/options', method: 'post', data: {} });
        },

        // SQL 查询
        executeQuery: (data: object) => {
            return request({ url: '/api/database/query/execute', method: 'post', data });
        },
        getQueryLogPage: (data: object) => {
            return request({ url: '/api/database/query/log-page', method: 'post', data });
        },

        // 备份恢复
        getBackupPolicyPage: (data: object) => {
            return request({ url: '/api/database/backup/policy-page', method: 'post', data });
        },
        addBackupPolicy: (data: object) => {
            return request({ url: '/api/database/backup/policy-add', method: 'post', data });
        },
        updateBackupPolicy: (data: object) => {
            return request({ url: '/api/database/backup/policy-edit', method: 'post', data });
        },
        deleteBackupPolicy: (data: object) => {
            return request({ url: '/api/database/backup/policy-delete', method: 'post', data });
        },
        toggleBackupPolicy: (data: object) => {
            return request({ url: '/api/database/backup/policy-toggle', method: 'post', data });
        },
        runBackup: (data: object) => {
            return request({ url: '/api/database/backup/run', method: 'post', data });
        },
        getBackupRecordPage: (data: object) => {
            return request({ url: '/api/database/backup/record-page', method: 'post', data });
        },
        deleteBackupRecord: (data: object) => {
            return request({ url: '/api/database/backup/record-delete', method: 'post', data });
        },
        restorePreview: (data: object) => {
            return request({ url: '/api/database/backup/restore-preview', method: 'post', data });
        },
        downloadBackup: (data: object) => {
            return request({ url: '/api/database/backup/download', method: 'post', data, responseType: 'blob' });
        },

        // 数据库监控
        getDbMonitorCurrent: (data: object) => {
            return request({ url: '/api/database/monitor/current', method: 'post', data });
        },
        getDbMonitorHistory: (data: object) => {
            return request({ url: '/api/database/monitor/history', method: 'post', data });
        },
    };
}
