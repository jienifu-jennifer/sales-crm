/**
 * Daily 模块 - 工作日报（一键快记）
 */

const Daily = {
  filterCustomerId: '',

  render() {
    const reports = this._filteredReports();
    const customers = Storage.getCustomers();
    const grouped = this._groupByDate(reports);

    const html = `
      <div class="mb-3">
        <select class="form-input" onchange="Daily.filterCustomer(this.value)">
          <option value="">全部客户</option>
          ${customers.map(c => `<option value="${c.id}" ${this.filterCustomerId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
        </select>
      </div>

      ${reports.length === 0 ? `
        <div class="empty-state">
          <svg class="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          <p>暂无日报记录</p>
          <p class="text-xs mt-2">点击右下角按钮开始记录</p>
        </div>
      ` : Object.entries(grouped).map(([date, list]) => `
        <div class="mb-4">
          <div class="flex items-center gap-2 mb-2 px-1">
            <span class="text-sm font-bold">${date}</span>
            <span class="text-xs text-gray-400">${list.length}条</span>
            ${date === todayStr() ? '<span class="text-[10px] bg-primary text-white px-1.5 rounded">今天</span>' : ''}
          </div>
          ${list.map(r => this._reportCard(r)).join('')}
        </div>
      `).join('')}

      <div style="height: 80px;"></div>

      <button class="fab" onclick="Daily.showForm()">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
      </button>
    `;
    document.getElementById('main-content').innerHTML = html;
  },

  _reportCard(r) {
    const c = Storage.getCustomerById(r.customerId);
    const actionMap = { '拜访': 'visit', '电话': 'call', '微信': 'wechat', '邮件': 'email', '会议': 'meeting' };
    const typeClass = actionMap[r.actionType] || 'visit';
    const moodMap = { '😊': '积极', '😐': '一般', '😟': '担忧', '😤': '受挫' };

    return `
      <div class="card daily-card ${typeClass}" onclick="Daily.showDetail('${r.id}')">
        <div class="flex justify-between items-start mb-1.5">
          <div class="flex items-center gap-2">
            <span class="font-semibold text-sm">${esc(c ? c.name : '未知客户')}</span>
            <span class="stage-badge stage-${Customers._stageClass(r.stage)}">${esc(r.stage)}</span>
          </div>
          <span class="text-xs text-gray-400">${r.duration}min</span>
        </div>
        <p class="text-sm text-gray-700 line-clamp-2 mb-2">${esc(r.content)}</p>
        <div class="flex items-center justify-between text-xs">
          <div class="flex items-center gap-2">
            <span class="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">${r.actionType}</span>
            ${r.mood ? `<span>${r.mood} ${moodMap[r.mood]}</span>` : ''}
            ${r.outcome ? `<span class="text-gray-500">产出: ${esc(r.outcome)}</span>` : ''}
          </div>
        </div>
        ${r.tomorrowPlan ? `
          <div class="mt-2 pt-2 border-t border-gray-100 text-xs text-primary">
            <span class="font-medium">明日计划:</span> ${esc(r.tomorrowPlan)}
          </div>
        ` : ''}
      </div>
    `;
  },

  _filteredReports() {
    let list = Storage.getReports();
    if (this.filterCustomerId) {
      list = list.filter(r => r.customerId === this.filterCustomerId);
    }
    return list;
  },

  _groupByDate(reports) {
    const groups = {};
    reports.forEach(r => {
      if (!groups[r.date]) groups[r.date] = [];
      groups[r.date].push(r);
    });
    return groups;
  },

  filterCustomer(id) {
    this.filterCustomerId = id;
    this.render();
  },

  // === 写日报表单（极简录入） ===
  showForm(preselectCustomerId) {
    const customers = Storage.getCustomers();
    const today = todayStr();

    app.showModal(`
      <div class="flex-1 overflow-y-auto p-4">
        <h2 class="text-lg font-bold mb-4">写日报</h2>
        <form id="daily-form" onsubmit="Daily.saveForm(event)">
          <div class="form-group">
            <label class="form-label">日期 *</label>
            <input class="form-input" name="date" type="date" value="${today}" required>
          </div>

          <div class="form-group">
            <label class="form-label">客户 *</label>
            <select class="form-input" name="customerId" required>
              <option value="">选择客户...</option>
              ${customers.map(c => `<option value="${c.id}" ${preselectCustomerId === c.id ? 'selected' : ''}>${esc(c.name)} [${c.grade}级]</option>`).join('')}
            </select>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="form-group">
              <label class="form-label">阶段 *</label>
              <select class="form-input" name="stage" required>
                <option value="初步接触">初步接触</option>
                <option value="需求挖掘">需求挖掘</option>
                <option value="方案确认" selected>方案确认</option>
                <option value="商务谈判">商务谈判</option>
                <option value="成交">成交</option>
                <option value="流失">流失</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">动作类型 *</label>
              <select class="form-input" name="actionType" required>
                <option value="拜访">拜访</option>
                <option value="电话" selected>电话</option>
                <option value="微信">微信</option>
                <option value="邮件">邮件</option>
                <option value="会议">会议</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">今天做了什么？ *</label>
            <textarea class="form-input" name="content" rows="3" placeholder="简短记录沟通要点..." required></textarea>
          </div>

          <div class="form-group">
            <label class="form-label">客户反馈 / 产出</label>
            <input class="form-input" name="outcome" placeholder="客户反应、达成的共识等">
          </div>

          <div class="form-group">
            <label class="form-label">耗时（分钟）</label>
            <div class="flex gap-2 flex-wrap">
              ${[15, 30, 60, 90, 120].map(m => `
                <label class="cursor-pointer">
                  <input type="radio" name="duration" value="${m}" class="peer hidden" ${m === 60 ? 'checked' : ''}>
                  <span class="inline-block px-3 py-1.5 rounded-lg border border-gray-200 text-sm peer-checked:bg-primary peer-checked:text-white peer-checked:border-primary transition-colors">${m}min</span>
                </label>
              `).join('')}
              <input type="number" name="duration_custom" class="form-input w-20" placeholder="其他">
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">客户情绪</label>
            <div class="flex gap-3">
              ${[['😊', '积极'], ['😐', '一般'], ['😟', '担忧'], ['😤', '受挫']].map(([emoji, label]) => `
                <label class="cursor-pointer flex flex-col items-center gap-1">
                  <input type="radio" name="mood" value="${emoji}" class="peer hidden">
                  <span class="text-2xl peer-checked:scale-110 peer-checked:opacity-100 opacity-50 transition-all">${emoji}</span>
                  <span class="text-[10px] text-gray-500 peer-checked:text-primary">${label}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">明日计划</label>
            <input class="form-input" name="tomorrowPlan" placeholder="下一步要做什么？会自动生成待办">
          </div>
        </form>
      </div>

      <div class="p-4 border-t border-gray-100 flex gap-3">
        <button type="button" class="btn btn-secondary flex-1" onclick="app.closeModal()">取消</button>
        <button type="button" class="btn btn-primary flex-1" onclick="document.getElementById('daily-form').dispatchEvent(new Event('submit'))">保存</button>
      </div>
    `);
  },

  saveForm(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const durationCustom = fd.get('duration_custom');
    const duration = durationCustom ? Number(durationCustom) : Number(fd.get('duration')) || 30;

    const data = {
      date: fd.get('date'),
      customerId: fd.get('customerId'),
      stage: fd.get('stage'),
      actionType: fd.get('actionType'),
      content: fd.get('content'),
      outcome: fd.get('outcome'),
      duration,
      mood: fd.get('mood') || '',
      tomorrowPlan: fd.get('tomorrowPlan')
    };

    Storage.saveReport(data);
    app.closeModal();
    this.render();
    app.updateTodoBadge();
    app.showToast('日报已保存');
  },

  // === 日报详情 ===
  showDetail(id) {
    const r = Storage.getReports().find(x => x.id === id);
    if (!r) return;
    const c = Storage.getCustomerById(r.customerId);

    app.showModal(`
      <div class="flex-1 overflow-y-auto p-4">
        <div class="flex justify-between items-start mb-3">
          <div>
            <span class="text-xs text-gray-400">${r.date} · ${r.actionType}</span>
            <h2 class="text-lg font-bold mt-1">${esc(c ? c.name : '未知客户')}</h2>
          </div>
          <span class="stage-badge stage-${Customers._stageClass(r.stage)}">${esc(r.stage)}</span>
        </div>

        <div class="bg-gray-50 rounded-lg p-4 mb-4">
          <p class="text-sm text-gray-800 leading-relaxed">${esc(r.content).replace(/\n/g, '<br>')}</p>
        </div>

        ${r.outcome ? `
          <div class="mb-4">
            <p class="text-xs text-gray-500 mb-1">客户反馈 / 产出</p>
            <p class="text-sm">${esc(r.outcome)}</p>
          </div>
        ` : ''}

        <div class="grid grid-cols-3 gap-3 mb-4">
          <div class="text-center bg-blue-50 rounded-lg p-3">
            <p class="text-xs text-gray-500">耗时</p>
            <p class="font-bold">${r.duration}min</p>
          </div>
          <div class="text-center bg-yellow-50 rounded-lg p-3">
            <p class="text-xs text-gray-500">心情</p>
            <p class="font-bold text-lg">${r.mood || '-'}</p>
          </div>
          <div class="text-center bg-green-50 rounded-lg p-3">
            <p class="text-xs text-gray-500">产出</p>
            <p class="font-bold">${r.outcome ? '有' : '无'}</p>
          </div>
        </div>

        ${r.tomorrowPlan ? `
          <div class="bg-primary-light rounded-lg p-3">
            <p class="text-xs text-primary font-medium mb-1">明日计划</p>
            <p class="text-sm text-gray-800">${esc(r.tomorrowPlan)}</p>
          </div>
        ` : ''}
      </div>

      <div class="p-4 border-t border-gray-100 flex gap-3">
        <button class="btn btn-secondary flex-1" onclick="app.closeModal()">关闭</button>
        <button class="btn btn-danger flex-1" onclick="if(confirm('删除这条日报？')){Storage.deleteReport('${r.id}');app.closeModal();Daily.render();}">删除</button>
      </div>
    `);
  }
};
