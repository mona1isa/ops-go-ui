import request from '/@/utils/request';

export function useCmdbApi() {
    return {
        // 资产台账
        getAssetPage: (data: object) => {
            return request({
                url: '/api/cmdb/asset/page',
                method: 'post',
                data,
            });
        },
        addAsset: (data: object) => {
            return request({
                url: '/api/cmdb/asset/add',
                method: 'post',
                data,
            });
        },
        updateAsset: (data: object) => {
            return request({
                url: '/api/cmdb/asset/edit',
                method: 'post',
                data,
            });
        },
        getAssetDetail: (data: object) => {
            return request({
                url: '/api/cmdb/asset/detail',
                method: 'post',
                data,
            });
        },
        deleteAsset: (data: object) => {
            return request({
                url: '/api/cmdb/asset/delete',
                method: 'post',
                data,
            });
        },
        transitionAsset: (data: object) => {
            return request({
                url: '/api/cmdb/asset/transition',
                method: 'post',
                data,
            });
        },
        importInstances: () => {
            return request({
                url: '/api/cmdb/asset/import',
                method: 'post',
                data: {},
            });
        },
        getAssetOptions: (data: object) => {
            return request({
                url: '/api/cmdb/asset/options',
                method: 'post',
                data,
            });
        },
        getChangeLog: (data: object) => {
            return request({
                url: '/api/cmdb/asset/change-log',
                method: 'post',
                data,
            });
        },

        // 标签
        getTagList: () => {
            return request({
                url: '/api/cmdb/tag/list',
                method: 'post',
                data: {},
            });
        },
        addTag: (data: object) => {
            return request({
                url: '/api/cmdb/tag/add',
                method: 'post',
                data,
            });
        },
        updateTag: (data: object) => {
            return request({
                url: '/api/cmdb/tag/edit',
                method: 'post',
                data,
            });
        },
        deleteTag: (data: object) => {
            return request({
                url: '/api/cmdb/tag/delete',
                method: 'post',
                data,
            });
        },
        setAssetTags: (data: object) => {
            return request({
                url: '/api/cmdb/tag/set',
                method: 'post',
                data,
            });
        },

        // 关联关系与拓扑
        addRelation: (data: object) => {
            return request({
                url: '/api/cmdb/relation/add',
                method: 'post',
                data,
            });
        },
        deleteRelation: (data: object) => {
            return request({
                url: '/api/cmdb/relation/delete',
                method: 'post',
                data,
            });
        },
        getRelationList: (data: object) => {
            return request({
                url: '/api/cmdb/relation/list',
                method: 'post',
                data,
            });
        },
        getGraphAll: (data: object) => {
            return request({
                url: '/api/cmdb/relation/graph-all',
                method: 'post',
                data,
            });
        },
        getGraph: (data: object) => {
            return request({
                url: '/api/cmdb/relation/graph',
                method: 'post',
                data,
            });
        },

        // IPAM 网段
        getSubnetPage: (data: object) => {
            return request({
                url: '/api/cmdb/subnet/page',
                method: 'post',
                data,
            });
        },
        addSubnet: (data: object) => {
            return request({
                url: '/api/cmdb/subnet/add',
                method: 'post',
                data,
            });
        },
        updateSubnet: (data: object) => {
            return request({
                url: '/api/cmdb/subnet/edit',
                method: 'post',
                data,
            });
        },
        deleteSubnet: (data: object) => {
            return request({
                url: '/api/cmdb/subnet/delete',
                method: 'post',
                data,
            });
        },
        getSubnetUsage: (data: object) => {
            return request({
                url: '/api/cmdb/subnet/usage',
                method: 'post',
                data,
            });
        },

        // 证书/域名到期告警
        getCertRulePage: (data: object) => {
            return request({
                url: '/api/cmdb/cert/rule/page',
                method: 'post',
                data,
            });
        },
        addCertRule: (data: object) => {
            return request({
                url: '/api/cmdb/cert/rule/add',
                method: 'post',
                data,
            });
        },
        updateCertRule: (data: object) => {
            return request({
                url: '/api/cmdb/cert/rule/edit',
                method: 'post',
                data,
            });
        },
        deleteCertRule: (data: object) => {
            return request({
                url: '/api/cmdb/cert/rule/delete',
                method: 'post',
                data,
            });
        },
        toggleCertRule: (data: object) => {
            return request({
                url: '/api/cmdb/cert/rule/toggle',
                method: 'post',
                data,
            });
        },
        silenceCertRule: (data: object) => {
            return request({
                url: '/api/cmdb/cert/rule/silence',
                method: 'post',
                data,
            });
        },
        getCertExpiring: (data: object) => {
            return request({
                url: '/api/cmdb/cert/expiring',
                method: 'post',
                data,
            });
        },
        getCertEvents: (data: object) => {
            return request({
                url: '/api/cmdb/cert/events',
                method: 'post',
                data,
            });
        },

        // 资产发现
        getDiscoveryPage: (data: object) => {
            return request({ url: '/api/cmdb/discovery/page', method: 'post', data });
        },
        createDiscovery: (data: object) => {
            return request({ url: '/api/cmdb/discovery/create', method: 'post', data });
        },
        getDiscoveryDetail: (data: object) => {
            return request({ url: '/api/cmdb/discovery/detail', method: 'post', data });
        },
        getDiscoveryResults: (data: object) => {
            return request({ url: '/api/cmdb/discovery/results', method: 'post', data });
        },
        importDiscovery: (data: object) => {
            return request({ url: '/api/cmdb/discovery/import-selected', method: 'post', data });
        },
        deleteDiscovery: (data: object) => {
            return request({ url: '/api/cmdb/discovery/delete', method: 'post', data });
        },

        // 证书生命周期
        createCertIssue: (data: object) => {
            return request({ url: '/api/cmdb/cert/issue/create', method: 'post', data });
        },
        getCertIssuePage: (data: object) => {
            return request({ url: '/api/cmdb/cert/issue/page', method: 'post', data });
        },
        getCertIssueDetail: (data: object) => {
            return request({ url: '/api/cmdb/cert/issue/detail', method: 'post', data });
        },
        renewCertIssue: (data: object) => {
            return request({ url: '/api/cmdb/cert/issue/renew', method: 'post', data });
        },
        previewCertDeploy: (data: object) => {
            return request({ url: '/api/cmdb/cert/deploy/preview', method: 'post', data });
        },
        confirmCertDeploy: (data: object) => {
            return request({ url: '/api/cmdb/cert/deploy/confirm', method: 'post', data });
        },
        getCertDeployPage: (data: object) => {
            return request({ url: '/api/cmdb/cert/deploy/page', method: 'post', data });
        },
        getCertDeployDetail: (data: object) => {
            return request({ url: '/api/cmdb/cert/deploy/detail', method: 'post', data });
        },
    };
}
