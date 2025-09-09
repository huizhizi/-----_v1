// 手机图片上传功能的核心JavaScript代码

// 重新设计的植物识别应用 - 移除方框绘制功能，专注于简洁的植物识别展示

class ImageUploader {
    constructor() {
        // 获取页面元素
        this.fileInput = document.getElementById('fileInput');
        this.imageContainer = document.getElementById('imageContainer');
        this.emptyState = document.getElementById('emptyState');
        this.loading = document.getElementById('loading');
        this.errorMessage = document.getElementById('errorMessage');
        this.successMessage = document.getElementById('successMessage');
        
        // 新增：coze相关元素
        this.cozeResult = document.getElementById('cozeResult');
        this.cozeContent = document.getElementById('cozeContent');
        this.cozeLoading = document.getElementById('cozeLoading');
        
        // 从安全配置中获取token
        this.token = this.getToken();
        
        // 存储图床链接
        this.currentImageUrl = null;
        this.currentDeleteUrl = null;
        
        // 新增：状态显示区域
        this.statusContainer = null;
        this.createStatusContainer();
        
        // 初始化事件监听
        this.init();
        
        // 初始化coze客户端
        this.initCoze();
    }

    // 初始化coze客户端
    initCoze() {
        try {
            // 使用config.js中的配置
            if (typeof cozeConfig !== 'undefined') {
                // 检查token是否有效
                if (!cozeConfig.token || !cozeConfig.workflowId || !cozeConfig.botId) {
                    console.error('Coze配置不完整:', {
                        hasToken: !!cozeConfig.token,
                        hasWorkflowId: !!cozeConfig.workflowId,
                        hasBotId: !!cozeConfig.botId
                    });
                    this.initCozeFallback();
                    return;
                }

                // 不依赖Coze SDK，直接使用HTTP API
                console.log('Coze HTTP API配置完成');
                this.cozeClient = true; // 标记为已配置
                this.showStatus('success', 'AI分析服务已连接', 'coze服务初始化成功');
            } else {
                console.error('cozeConfig未定义，请检查config.js是否正确加载');
                this.showStatus('warning', 'AI分析服务未连接', 'coze功能暂时不可用');
                this.initCozeFallback();
            }
        } catch (error) {
            console.error('coze初始化失败:', error);
            this.showStatus('warning', 'AI分析服务未连接', 'coze功能暂时不可用');
            this.initCozeFallback();
        }
    }

    // 备用方案：使用fetch API直接调用
    initCozeFallback() {
        console.log('使用备用方案：直接API调用');
        
        // 获取配置信息 - 完全依赖config.js中的配置
        if (typeof cozeConfig === 'undefined' || !cozeConfig.token || !cozeConfig.workflowId || !cozeConfig.botId) {
            console.error('配置不完整，备用方案无法启动');
            this.showStatus('error', '配置错误', '请配置Coze相关环境变量');
            return;
        }
        
        const config = cozeConfig;

        this.cozeClient = {
            workflows: {
                runs: {
                    create: async (params) => {
                        const response = await fetch(`${config.apiUrl}/v1/workflow/run`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${config.token}`,
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({
                                workflow_id: params.workflow_id || config.workflowId,
                                parameters: params.parameters,
                                bot_id: config.botId
                            })
                        });
                        
                        if (!response.ok) {
                            throw new Error(`API调用失败: ${response.status}`);
                        }
                        
                        return response.json();
                    }
                }
            }
        };
        
        this.showStatus('info', 'AI分析服务已连接', '使用备用API方案');
    }

    // 创建状态显示容器
    createStatusContainer() {
        const container = document.createElement('div');
        container.id = 'statusContainer';
        container.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            width: 320px;
            max-height: 200px;
            overflow-y: auto;
            z-index: 1000;
            font-family: monospace;
            font-size: 12px;
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        `;
        document.body.appendChild(container);
        this.statusContainer = container;
    }

    // 显示状态信息（3秒后自动消失）
    showStatus(type, message, details = '') {
        // 清空之前的状态
        this.statusContainer.innerHTML = '';
        
        const statusDiv = document.createElement('div');
        
        // 根据类型设置样式
        let backgroundColor, borderColor, textColor;
        switch(type) {
            case 'info':
                backgroundColor = '#e3f2fd';
                borderColor = '#2196f3';
                textColor = '#1976d2';
                break;
            case 'success':
                backgroundColor = '#e8f5e8';
                borderColor = '#4caf50';
                textColor = '#2e7d32';
                break;
            case 'warning':
                backgroundColor = '#fff3e0';
                borderColor = '#ff9800';
                textColor = '#f57c00';
                break;
            case 'error':
                backgroundColor = '#ffebee';
                borderColor = '#f44336';
                textColor = '#c62828';
                break;
            default:
                backgroundColor = '#f5f5f5';
                borderColor = '#9e9e9e';
                textColor = '#424242';
        }

        statusDiv.style.cssText = `
            background: ${backgroundColor};
            border-left: 4px solid ${borderColor};
            color: ${textColor};
            padding: 12px 15px;
            margin: 0;
            font-size: 13px;
            line-height: 1.4;
            transition: opacity 0.3s ease;
        `;

        const time = new Date().toLocaleTimeString();
        statusDiv.innerHTML = `
            <div style="font-weight: bold; margin-bottom: 4px; font-size: 14px;">
                ${type.toUpperCase()} - ${time}
            </div>
            <div style="margin-bottom: 2px;">${message}</div>
            ${details ? `<div style="margin-top: 6px; font-size: 11px; opacity: 0.8; border-top: 1px solid rgba(0,0,0,0.1); padding-top: 6px;">${details}</div>` : ''}
        `;

        this.statusContainer.appendChild(statusDiv);
        
        // 3秒后自动消失
        setTimeout(() => {
            statusDiv.style.opacity = '0';
            setTimeout(() => {
                this.clearStatus();
            }, 300);
        }, 3000);
    }

    // 清除状态显示
    clearStatus() {
        this.statusContainer.innerHTML = '';
    }

    init() {
        // 监听文件选择事件
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // 防止页面缩放（移动端优化）
        document.addEventListener('gesturestart', (e) => e.preventDefault());
        document.addEventListener('dblclick', (e) => e.preventDefault());
    }

    // 安全获取token的方法
    getToken() {
        // 方法1：从配置文件获取
        if (typeof window !== 'undefined' && window.imageUploadConfig) {
            return window.imageUploadConfig.token;
        }
        
        // 方法2：从URL参数获取
        const urlParams = new URLSearchParams(window.location.search);
        const tokenFromUrl = urlParams.get('token');
        if (tokenFromUrl) {
            return tokenFromUrl;
        }
        
        // 方法3：从localStorage获取
        const savedToken = localStorage.getItem('imageHostToken');
        if (savedToken) {
            return savedToken;
        }
        
        // 方法4：提示用户输入
        const userToken = prompt('请输入您的图床token：');
        if (userToken) {
            localStorage.setItem('imageHostToken', userToken);
            return userToken;
        }
        
        // 如果没有token，显示友好的提示
        console.error('未找到图床token，请先配置token');
        this.showStatus('请先配置图床token才能上传图片', 'error');
        return null;
    }

    // 检查token是否有效
    validateToken() {
        if (!this.token) {
            this.showStatus('图床token未配置，无法上传图片', 'error');
            return false;
        }
        
        if (this.token.length < 10) {
            this.showStatus('token格式不正确，请检查配置', 'error');
            return false;
        }
        
        return true;
    }

    // 处理文件选择
    handleFileSelect(event) {
        const files = Array.from(event.target.files);
        
        if (files.length === 0) return;
        
        // 限制只能上传一张图片
        if (files.length > 1) {
            this.showStatus('error', '上传限制', '一次只能上传一张图片');
            this.showError('一次只能上传一张图片');
            event.target.value = '';
            return;
        }

        const file = files[0];
        
        // 显示文件信息
        this.showStatus('info', '文件选择成功', 
            `文件名: ${file.name}\n大小: ${(file.size / (1024 * 1024)).toFixed(2)}MB\n类型: ${file.type}`);

        this.showLoading();
        this.hideMessages();
        
        // 处理单个文件
        this.processFile(file)
            .then(() => {
                this.hideLoading();
                this.hideEmptyState();
            })
            .catch(error => {
                this.hideLoading();
                this.showStatus('error', '处理失败', error.message);
                this.showError(error.message);
            });
        
        // 清空input，允许重复选择相同文件
        event.target.value = '';
    }

    // 处理单个文件 - 先显示本地图片，再上传到图床，然后调用coze
    async processFile(file) {
        try {
            // 验证文件类型
            if (!file.type.startsWith('image/')) {
                throw new Error('请选择有效的图片文件（JPG、PNG、GIF等格式）');
            }

            // 验证文件大小（20MB限制）
            if (file.size > 20 * 1024 * 1024) {
                throw new Error(`图片大小不能超过20MB（当前${(file.size / (1024 * 1024)).toFixed(2)}MB）`);
            }

            // 检查token是否设置
            if (!this.validateToken()) {
                throw new Error('请先配置图床token');
            }

            // 先显示本地图片
            this.displayLocalImage(file);
            
            // 然后在后台上传到图床
            const uploadData = await this.uploadToImageHost(file);
            this.currentImageUrl = uploadData.url;
            this.currentDeleteUrl = uploadData.delete_url;
            
            // 使用状态提示显示链接信息，不再添加到图片区域
            this.showStatus('success', '上传成功', 
                `图床链接：${uploadData.url}\n删除链接：${uploadData.delete_url || '无'}`);
            
            // 上传成功后，调用coze分析
            await this.analyzeWithCoze(uploadData.url);
            
        } catch (error) {
            console.error('处理文件时出错:', error);
            this.showStatus('error', '处理失败', error.message);
            this.showError(error.message);
            throw error;
        }
    }

    // 调用coze工作流分析图片
    async analyzeWithCoze(imageUrl) {
        if (!this.cozeClient) {
            this.showStatus('warning', 'AI分析不可用', 'coze服务未初始化');
            return;
        }

        try {
            // 获取配置 - 始终使用全局配置
            if (typeof cozeConfig === 'undefined') {
                throw new Error('Coze配置未找到，请检查config.js是否正确加载');
            }
            
            const config = cozeConfig;

            // 显示coze分析区域
            this.cozeResult.style.display = 'block';
            this.cozeLoading.style.display = 'block';
            this.cozeContent.textContent = '正在分析图片...';
            
            this.showStatus('info', '开始AI分析', `正在分析图片: ${imageUrl}`);
            
            // 使用Coze官方正确的API端点
            const response = await fetch(`${config.apiUrl}/v1/workflow/run`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${config.token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify({
                    workflow_id: config.workflowId,
                    parameters: {
                        bot_id: config.botId,
                        image: imageUrl,  // 修改参数名，与Coze工作流期望的一致
                        language: 'zh'
                    },
                    stream: false
                })
            });
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('Coze API错误:', response.status, errorText);
                throw new Error(`HTTP ${response.status}: ${errorText}`);
            }
            
            const result = await response.json();
            
            console.log('coze分析结果:', result);
            
            // 处理coze返回的结果
            let resultHtml = '';
            
            if (result && result.data) {
                try {
                    let flowersData = result.data;
                    
                    // 处理嵌套JSON字符串的情况
                    if (typeof flowersData === 'string') {
                        // 如果是字符串，先尝试解析第一层
                        try {
                            flowersData = JSON.parse(flowersData);
                        } catch (e) {
                            console.log('第一层JSON解析失败，使用原始字符串', e);
                        }
                    }
                    
                    // 检查是否有output字段（Coze的标准格式）
                    if (flowersData.output) {
                        // 如果output是字符串，处理多花卉格式
                        if (typeof flowersData.output === 'string') {
                            flowersData = this.parseMultipleFlowers(flowersData.output);
                        } else {
                            flowersData = flowersData.output;
                        }
                    }
                    
                    // 确保是数组格式
                    if (!Array.isArray(flowersData)) {
                        flowersData = [flowersData];
                    }
                    
                    console.log('解析后的花卉数据:', flowersData);
                    resultHtml = this.generateFlowersDisplay(flowersData);
                    
                } catch (e) {
                    console.log('JSON解析失败，使用简单显示', e);
                    resultHtml = this.generateSimpleDisplay(response.data);
                }
            } else {
                resultHtml = '<div style="color: #666; text-align: center; padding: 20px;">未识别到植物信息</div>';
            }
            
            // 显示分析结果
            this.cozeLoading.style.display = 'none';
            this.cozeContent.innerHTML = resultHtml;
            
            this.showStatus('success', 'AI分析完成', '植物识别成功');
            
        } catch (error) {
            console.error('coze分析失败:', error);
            this.cozeLoading.style.display = 'none';
            this.cozeContent.innerHTML = `
                <div style="background: #ffebee; padding: 15px; border-radius: 8px; border: 1px solid #f44336;">
                    <strong style="color: #c62828;">分析失败</strong><br>
                    <div style="margin-top: 10px; color: #c62828;">${error.message}</div>
                </div>
            `;
            this.showStatus('error', 'AI分析失败', error.message);
        }
    }

    // 解析多花卉格式
    parseMultipleFlowers(outputString) {
        try {
            // 尝试直接解析为JSON数组
            return JSON.parse(`[${outputString}]`);
        } catch (e) {
            console.log('直接解析失败，尝试手动解析', e);
            
            // 手动解析多个独立JSON对象
            const flowers = [];
            const jsonRegex = /\{\s*"name"[^}]*\}/g;
            const matches = outputString.match(jsonRegex);
            
            if (matches) {
                matches.forEach(match => {
                    try {
                        const flower = JSON.parse(match);
                        flowers.push(flower);
                    } catch (parseError) {
                        console.log('解析单个花卉失败:', parseError);
                    }
                });
            }
            
            // 如果没有匹配到，尝试提取关键字段
            if (flowers.length === 0) {
                const lines = outputString.split('\n');
                let currentFlower = {};
                
                lines.forEach(line => {
                    line = line.trim();
                    if (line.startsWith('{')) {
                        currentFlower = {};
                    } else if (line.includes('"name"')) {
                        const nameMatch = line.match(/"name"\s*:\s*"([^"]*)"/);
                        if (nameMatch) currentFlower.name = nameMatch[1];
                    } else if (line.includes('"description"')) {
                        const descMatch = line.match(/"description"\s*:\s*"([^"]*)"/);
                        if (descMatch) currentFlower.description = descMatch[1];
                    } else if (line === '},' || line === '}') {
                        if (currentFlower.name) {
                            flowers.push(currentFlower);
                        }
                        currentFlower = {};
                    }
                });
            }
            
            return flowers;
        }
    }

    // 生成简洁的花卉展示界面
    extractFlowerData(flower) {
        // 提取名称 - 支持多种可能的字段名
        let name = '未知植物';
        const nameFields = ['name', '花的名称', '花名', '植物名称', 'plantName', 'flowerName', 'title', '物种名称'];
        for (let field of nameFields) {
            if (flower[field] && flower[field].trim()) {
                name = flower[field].trim();
                break;
            }
        }
        
        // 提取描述 - 支持多种可能的字段名
        let description = '暂无详细介绍';
        const descFields = ['description', '花的简介', '简介', '介绍', '描述', '详情', 'detail', 'intro', 'description_cn', 'info'];
        for (let field of descFields) {
            if (flower[field] && flower[field].trim()) {
                description = flower[field].trim();
                break;
            }
        }
        
        return { name, description };
    }

    // 简化的花卉展示界面 - 添加方框绘制功能
    generateFlowersDisplay(flowers) {
        if (!flowers || flowers.length === 0) {
            return '<div style="color: #666; text-align: center; padding: 20px;">未识别到植物</div>';
        }
    
        // 绘制方框
        setTimeout(() => {
            this.drawBoxesOnImage(flowers);
        }, 100);
    
        let html = '<div style="display: flex; flex-direction: column; gap: 15px;">';
        
        // 定义简洁的颜色方案
        const gradients = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
        ];
        
        flowers.forEach((flower, index) => {
            const { name, description } = this.extractFlowerData(flower);
            
            html += `
                <div style="
                    background: ${gradients[index % gradients.length]};
                    border-radius: 12px;
                    padding: 20px;
                    color: white;
                    box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
                ">
                    <div style="font-size: 24px; font-weight: bold; margin-bottom: 10px;">
                        🌸 ${name}
                    </div>
                    <div style="font-size: 16px; line-height: 1.5; opacity: 0.95;">
                        ${description}
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    // 简化版显示（只提取关键信息）
    generateSimpleDisplay(data) {
        if (typeof data === 'string') {
            // 如果是字符串，尝试提取花名和介绍
            const lines = data.split('\n');
            let name = '';
            let desc = '';
            
            lines.forEach(line => {
                if (line.includes('名称') || line.includes('花名') || line.includes('植物')) {
                    name = line.replace(/.*[:：]\s*/, '').trim();
                } else if (line.includes('介绍') || line.includes('简介') || line.includes('描述')) {
                    desc = line.replace(/.*[:：]\s*/, '').trim();
                }
            });
            
            if (name && desc) {
                return this.generateFlowersDisplay([{name, description: desc}]);
            }
            
            return `<div style="background: #f5f5f5; padding: 15px; border-radius: 8px;">${data}</div>`;
        }
        
        return '<div style="color: #666;">无法解析识别结果</div>';
    }

    // 显示本地图片
    displayLocalImage(file) {
        const reader = new FileReader();
        reader.onloadstart = () => {
            this.showStatus('info', '读取本地图片', '正在将图片转换为本地预览...');
            // 立即隐藏空状态提示
            this.hideEmptyState();
        };
        reader.onload = (e) => {
            this.createImagePreview(e.target.result);
            this.showStatus('success', '本地图片显示成功', '图片已在本地显示');
        };
        reader.onerror = () => {
            this.showStatus('error', '本地图片读取失败', '无法读取图片文件');
        };
        reader.readAsDataURL(file);
    }

    // 上传到图床
    async uploadToImageHost(file) {
        const formData = new FormData();
        formData.append('file', file);
        
        this.showStatus('info', '开始上传', `正在上传 ${file.name} 到图床...`);
        
        try {
            const response = await fetch('https://picui.cn/api/v1/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.token}`,
                    'Accept': 'application/json'
                },
                body: formData
            });
            
            // 处理响应状态码
            if (response.status === 401) {
                throw new Error('未登录或授权失败');
            } else if (response.status === 403) {
                throw new Error('管理员关闭了接口功能或没有权限');
            } else if (response.status === 429) {
                throw new Error('超出请求配额，请求受限');
            } else if (response.status === 500) {
                throw new Error('服务端出现异常');
            } else if (!response.ok) {
                throw new Error(`HTTP错误! 状态码: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('服务器返回数据:', data);
            
            // 根据返回数据结构提取图片URL
            if (data.status === true) {
                let imageUrl;
                let deleteUrl = null;
                
                if (data.data && data.data.links && data.data.links.url) {
                    imageUrl = data.data.links.url;
                    deleteUrl = data.data.links.delete_url || null;
                } else if (data.links && data.links.url) {
                    imageUrl = data.links.url;
                    deleteUrl = data.links.delete_url || null;
                } else if (data.url) {
                    imageUrl = data.url;
                } else {
                    throw new Error('返回数据中未找到图片URL');
                }
                
                this.showStatus('success', '上传成功', `图片已上传到图床`);
                return {
                    url: imageUrl,
                    delete_url: deleteUrl
                };
                
            } else {
                throw new Error(data.message || '上传失败');
            }
            
        } catch (error) {
            console.error('上传错误:', error);
            this.showStatus('error', '上传失败', error.message);
            throw error;
        }
    }

    // 显示图床链接 - 移除此方法，避免干扰原图片区域
    // showImageLinks方法已删除，链接信息将通过状态提示显示
    
    // 创建图片预览（显示本地图片）
    createImagePreview(dataUrl) {
        // 清空之前的图片和链接
        this.imageContainer.innerHTML = '';
        
        const img = document.createElement('img');
        img.src = dataUrl;
        img.alt = '本地图片预览';
        img.style.cssText = `
            width: 100%;
            height: auto;
            border-radius: 0;
            box-shadow: none;
            margin-bottom: 15px;
        `;
        
        this.imageContainer.appendChild(img);
        
        // 淡入动画
        img.style.opacity = '0';
        setTimeout(() => {
            img.style.transition = 'opacity 0.3s ease';
            img.style.opacity = '1';
        }, 50);
    }

    // 显示图床链接
    showImageLinks(imageUrl, deleteUrl) {
        // 创建链接显示区域
        const linkContainer = document.createElement('div');
        linkContainer.style.cssText = `
            background: #f5f5f5;
            padding: 15px;
            border-radius: 8px;
            margin-top: 10px;
            font-family: monospace;
            font-size: 12px;
            word-break: break-all;
        `;

        // 图片链接
        const imageLinkDiv = document.createElement('div');
        imageLinkDiv.style.cssText = 'margin-bottom: 10px;';
        imageLinkDiv.innerHTML = `
            <strong>图床链接：</strong><br>
            <a href="${imageUrl}" target="_blank" style="color: #667eea; text-decoration: none;">
                ${imageUrl}
            </a><br>
            <small>（点击链接可查看图床图片）</small>
        `;

        // 删除链接
        const deleteLinkDiv = document.createElement('div');
        deleteLinkDiv.style.cssText = 'color: #999;';
        deleteLinkDiv.innerHTML = `
            <strong>删除链接：</strong><br>
            ${deleteUrl}<br>
            <small>（复制此链接可删除图床图片）</small>
        `;

        linkContainer.appendChild(imageLinkDiv);
        linkContainer.appendChild(deleteLinkDiv);
        
        this.imageContainer.appendChild(linkContainer);
    }

    // 显示/隐藏加载状态
    showLoading() {
        this.loading.style.display = 'block';
        this.showStatus('info', '加载中', '正在处理图片，请稍候...');
    }

    hideLoading() {
        this.loading.style.display = 'none';
    }

    // 显示/隐藏消息（3秒后自动消失）
    showError(message) {
        this.errorMessage.textContent = message;
        this.errorMessage.style.display = 'block';
        setTimeout(() => this.hideMessages(), 3000);
    }

    showSuccess(message) {
        this.successMessage.textContent = message;
        this.successMessage.style.display = 'block';
        setTimeout(() => this.hideMessages(), 3000);
    }

    hideMessages() {
        this.errorMessage.style.display = 'none';
        this.successMessage.style.display = 'none';
    }

    hideEmptyState() {
        this.emptyState.style.display = 'none';
    }
    
    // 清除本地存储的token（重置功能）
    clearToken() {
        localStorage.removeItem('imageHostToken');
        this.showStatus('token已清除，请重新配置', 'info');
    }

    // 提取花卉坐标数据
    extractCoordinates(flower) {
        // 提取坐标 - 支持多种可能的字段名
        let x = 0, y = 0, w = 1, h = 1;
        
        // 尝试提取x坐标
        const xFields = ['x', 'x坐标', 'left', 'positionX'];
        for (let field of xFields) {
            if (flower[field] !== undefined) {
                x = parseFloat(flower[field]) || 0;
                break;
            }
        }
        
        // 尝试提取y坐标
        const yFields = ['y', 'y坐标', 'top', 'positionY'];
        for (let field of yFields) {
            if (flower[field] !== undefined) {
                y = parseFloat(flower[field]) || 0;
                break;
            }
        }
        
        // 尝试提取宽度
        const wFields = ['w', 'width', '宽度', 'w百分比'];
        for (let field of wFields) {
            if (flower[field] !== undefined) {
                w = parseFloat(flower[field]) || 0.2;
                break;
            }
        }
        
        // 尝试提取高度
        const hFields = ['h', 'height', '高度', 'h百分比'];
        for (let field of hFields) {
            if (flower[field] !== undefined) {
                h = parseFloat(flower[field]) || 0.2;
                break;
            }
        }
        
        return { x, y, w, h };
    }

    // 在原图上绘制方框 - 修复边界问题
    drawBoxesOnImage(flowers) {
        const img = this.imageContainer.querySelector('img');
        if (!img) return;
    
        // 移除旧的方框
        const oldBoxes = this.imageContainer.querySelectorAll('.flower-box');
        oldBoxes.forEach(box => box.remove());
    
        // 等待图片加载完成，确保能获取到正确尺寸
        if (!img.complete) {
            img.onload = () => this.drawBoxesOnImage(flowers);
            return;
        }
    
        // 获取图片容器的实际显示尺寸
        const containerRect = this.imageContainer.getBoundingClientRect();
        const containerWidth = containerRect.width;
        const containerHeight = containerRect.height;
    
        // 获取图片的实际显示尺寸（考虑CSS缩放）
        const imgWidth = img.offsetWidth;
        const imgHeight = img.offsetHeight;
    
        flowers.forEach((flower, index) => {
            const { x, y, w, h } = this.extractCoordinates(flower);
            const { name } = this.extractFlowerData(flower);
            
            // 限制坐标范围，防止超出边界
            const safeX = Math.max(0, Math.min(x, 1 - w)); // 确保x + w <= 1
            const safeY = Math.max(0, Math.min(y, 1 - h)); // 确保y + h <= 1
            
            // 如果w或h过大，按比例缩小
            const safeW = Math.min(w, 1 - safeX);
            const safeH = Math.min(h, 1 - safeY);
    
            // 创建方框容器
            const box = document.createElement('div');
            box.className = 'flower-box';
            box.style.cssText = `
                position: absolute;
                left: ${safeX * 100}%;
                top: ${safeY * 100}%;
                width: ${safeW * 100}%;
                height: ${safeH * 100}%;
                border: 2px solid;
                border-radius: 4px;
                pointer-events: none;
                z-index: 10;
                box-sizing: border-box;
            `;
            
            // 设置方框颜色
            const colors = ['#ff4757', '#ffa502', '#2ed573', '#5352ed', '#ff6348', '#70a1ff'];
            const color = colors[index % colors.length];
            box.style.borderColor = color;
            
            // 创建标签 - 确保标签不会超出边界
            const label = document.createElement('div');
            const labelText = name.length > 8 ? name.substring(0, 8) + '...' : name;
            label.style.cssText = `
                position: absolute;
                top: -20px;
                left: 0;
                background: ${color};
                color: white;
                padding: 2px 6px;
                border-radius: 3px;
                font-size: 11px;
                font-weight: bold;
                white-space: nowrap;
                max-width: 80px;
                overflow: hidden;
                text-overflow: ellipsis;
            `;
            label.textContent = labelText;
            
            // 如果方框太靠近顶部，将标签放在方框内部
            if (safeY < 0.1) {
                label.style.top = '2px';
            }
            
            // 如果方框太靠近右侧，将标签左对齐
            if (safeX + safeW > 0.9) {
                label.style.left = 'auto';
                label.style.right = '0';
            }
            
            box.appendChild(label);
            this.imageContainer.style.position = 'relative';
            this.imageContainer.appendChild(box);
        });
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new ImageUploader();
    console.log('图片上传+AI分析应用已初始化');
});

// 移动端触摸优化
document.addEventListener('touchstart', function() {}, {passive: true});

// Coze配置已通过config.js统一管理，此处不再需要硬编码配置