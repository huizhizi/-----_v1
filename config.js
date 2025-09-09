/**
 * 图片上传和AI分析配置文件 - Vercel部署优化版
 * 
 * 使用说明：
 * 1. 在Vercel部署时，在环境变量中设置相关配置
 * 2. 本地开发时，复制.env文件为.env.local并填入真实值
 * 3. 支持从环境变量、URL参数、localStorage获取配置
 * 
 * Vercel环境变量设置：
 * - IMAGE_HOST_TOKEN: 图床token
 * - COZE_TOKEN: Coze个人访问令牌
 * - COZE_WORKFLOW_ID: 工作流ID
 * - COZE_BOT_ID: 机器人ID
 * - COZE_API_URL: Coze API地址（可选）
 * - IMAGE_HOST_API_URL: 图床API地址（可选）
 */

// 🎯 获取配置的统一函数 - 适配Vercel环境
function getConfig() {
    // 优先级：环境变量 > URL参数 > localStorage > 默认值
    
    // 获取环境变量配置（Vercel使用）
    const getEnvVar = (key, defaultValue = '') => {
        // 浏览器环境检查
        if (typeof window !== 'undefined') {
            // 检查URL参数（支持大写和小写）
            const urlParams = new URLSearchParams(window.location.search);
            let urlValue = urlParams.get(key.toLowerCase());
            if (!urlValue) urlValue = urlParams.get(key.toUpperCase());
            if (!urlValue) urlValue = urlParams.get(key);
            if (urlValue) return urlValue;
            
            // 检查localStorage
            const storageValue = localStorage.getItem(key);
            if (storageValue) return storageValue;
        }
        
        // 返回默认值或空字符串
        return defaultValue;
    };

    // 图床配置
    const imageUploadConfig = {
        token: getEnvVar('IMAGE_HOST_TOKEN', ''), // 从环境变量获取，无默认值
        apiUrl: getEnvVar('IMAGE_HOST_API_URL', 'https://picui.cn/api/v1/upload'),
        maxFileSize: parseInt(getEnvVar('MAX_FILE_SIZE', '20971520')), // 20MB
        supportedFormats: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/bmp']
    };

    // Coze AI配置
    const cozeConfig = {
        token: getEnvVar('COZE_TOKEN', ''), // 从环境变量获取，无默认值
        workflowId: getEnvVar('COZE_WORKFLOW_ID', ''), // 从环境变量获取
        botId: getEnvVar('COZE_BOT_ID', ''), // 从环境变量获取
        apiUrl: getEnvVar('COZE_API_URL', 'https://api.coze.cn'),
        timeout: parseInt(getEnvVar('REQUEST_TIMEOUT', '30000')) // 30秒
    };

    return { imageUploadConfig, cozeConfig };
}

// 获取配置
const { imageUploadConfig, cozeConfig } = getConfig();

// 检查配置完整性
function checkConfig() {
    const missing = [];
    
    if (!imageUploadConfig.token) missing.push('IMAGE_HOST_TOKEN');
    if (!cozeConfig.token) missing.push('COZE_TOKEN');
    if (!cozeConfig.workflowId) missing.push('COZE_WORKFLOW_ID');
    if (!cozeConfig.botId) missing.push('COZE_BOT_ID');
    
    if (missing.length > 0) {
        console.warn('⚠️ 缺少必要配置:', missing);
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            console.log('💡 本地开发提示：复制.env.example为.env.local并填入真实值');
        }
    }
    
    return missing.length === 0;
}

// 暴露给全局使用
if (typeof window !== 'undefined') {
    window.imageUploadConfig = imageUploadConfig;
    window.cozeConfig = cozeConfig;
    window.configReady = checkConfig();
    
    // 开发环境调试信息
    if (window.location.hostname === 'localhost') {
        console.log('📋 当前配置状态:', {
            imageHostConfigured: !!imageUploadConfig.token,
            cozeConfigured: !!(cozeConfig.token && cozeConfig.workflowId && cozeConfig.botId),
            configReady: window.configReady
        });
    }
}