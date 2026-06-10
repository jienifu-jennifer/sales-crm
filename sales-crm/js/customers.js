/**
 * Customers 模块 - 客户卡片（作战地图简化版）
 */

const Customers = {
  filter: { grade: '', stage: '', search: '' },

  render() {
    const customers = this._filteredCustomers();
    const html = `
      <div class="search-box">
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
        <input type="text" placeholder="搜索客户名称..." value="${this.filter.search}" oninput="Customers.onSearch(this.value)">
      </div>

      <div class="filter-bar">
        <button class="filter-chip ${this.filter.grade === '' ? 'active' : ''}" onclick="Customers.setGradeFilter('')">全部</button>
        <button class="filter-chip ${this.filter.grade === 'A' ? 'active' : ''}" onclick="Customers.setGradeFilter('A')">A级战略</button>
        <button class="filter-chip ${this.filter.grade === 'B' ? 'active' : ''}" onclick="Customers.setGradeFilter('B')">B级核心</button>
        <button class="filter-chip ${this.filter.grade === 'C' ? 'active' : ''}" onclick="Customers.setGradeFilter('C')">C级潜力</button>
      </div>

      <div class="filter-bar">
        <button class="filter-chip ${this.filter.stage === '' ? 'active' : ''}" onclick="Customers.setStageFilter('')">全部阶段</button>
        <button class="filter-chip ${this.filter.stage === '初步接触' ? 'active' : ''}" onclick="Customers.setStageFilter('初步接触')">初步接触</button>
        <button class="filter-chip ${this.filter.stage === '需求挖掘' ? 'active' : ''}" onclick="Customers.setStageFilter('需求挖掘')">需求挖掘</button>
        <button class="filter-chip ${this.filter.stage === '方案确认' ? 'active' : ''}" onclick="Customers.setStageFilter('方案确认')">方案确认</button>
        <button class="filter-chip ${this.filter.stage === '商务谈判' ? 'active' : ''}" onclick="Customers.setStageFilter('商务谈判')">商务谈判</button>
        <button class="filter-chip ${this.filter.stage === '成交' ? 'active' : ''}" onclick="Customers.setStageFilter('成交')">成交</button>
        <button class="filter-chip ${this.filter.stage === '流失' ? 'active' : ''}" onclick="Customers.setStageFilter('流失')">流失</button>
      </div>

      ${customers.length === 0 ? `
        <div class="empty-state">
          <svg class="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          <p>暂无客户数据</p>
        </div>
      ` : customers.map(c => this._cardHtml(c)).join('')}

      <div style="height: 80px;"></div>
    `;
    document.getElementById('main-content').innerHTML = html;
  },

  _cardHtml(c) {
    const days = daysDiff(c.lastContactDate);
    const nextDays = daysUntil(c.nextActionDate);
    const progressPct = c.annualTarget > 0 ? Math.min(100, Math.round(c.currentProgress / c.annualTarget * 100)) : 0;
    const riskClass = c.churnRisk >= 60 ? 'high' : c.churnRisk >= 30 ? 'medium' : 'low';

    return `
      <div class="card" onclick="Customers.showDetail('${c.id}')">
        <div class="flex justify-between items-start mb-2">
          <div>
            <h3 class="font-bold text-base">${esc(c.name)}</h3>
            <p class="text-xs text-gray-500 mt-0.5">${esc(c.industry)} · ${esc(c.decisionMaker || '未设置决策人')}</p>
          </div>
          <div class="flex gap-1">
            <span class="tag tag-${c.grade.toLowerCase()}">${c.grade}级</span>
            <span class="stage-badge stage-${this._stageClass(c.stage)}">${esc(c.stage)}</span>
          </div>
        </div>

        <div class="flex items-center gap-3 mb-2 text-xs">
          <div class="flex-1">
            <div class="flex justify-between mb-1">
              <span class="text-gray-500">年度目标</span>
              <span class="font-medium">${c.currentProgress}/${c.annualTarget}万 (${progressPct}%)</span>
            </div>
            <div class="risk-bar">
              <div class="risk-bar-fill ${riskClass}" style="width: ${progressPct}%"></div>
            </div>
          </div>
        </div>

        <div class="flex justify-between items-center text-xs mt-3 pt-2 border-t border-gray-100">
          <div class="flex items-center gap-2">
            <span class="${days > 7 ? 'text-danger font-semibold' : days > 3 ? 'text-warning' : 'text-gray-500'}">
              ${days === 0 ? '今天联系过' : days === 999 ? '未联系' : `${days}天未联系`}
            </span>
          </div>
          <div class="flex items-center gap-1 ${nextDays < 0 ? 'text-danger' : nextDays <= 1 ? 'text-primary font-medium' : 'text-gray-500'}">
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            ${nextDays < 0 ? `逾期${Math.abs(nextDays)}天` : nextDays === 0 ? '今天' : `${nextDays}天后`}
            · ${esc(c.nextAction || '无计划')}
          </div>
        </div>

        ${c.riskSignal ? `
          <div class="mt-2 text-xs text-danger bg-red-50 px-2 py-1 rounded">
            ⚠ ${esc(c.riskSignal)}
          </div>
        ` : ''}
      </div>
    `;
  },

  _stageClass(stage) {
    const map = { '初步接触': 'initial', '需求挖掘': 'demand', '方案确认': 'proposal', '商务谈判': 'negotiate', '成交': 'won', '流失': 'lost' };
    return map[stage] || 'initial';
  },

  _filteredCustomers() {
    let list = Storage.getCustomers();
    if (this.filter.grade) list = list.filter(c => c.grade === this.filter.grade);
    if (this.filter.stage) list = list.filter(c => c.stage === this.filter.stage);
    if (this.filter.search) {
      const s = this.filter.search.toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(s) || c.industry.toLowerCase().includes(s));
    }
    // 默认排序：最后接触日倒序
    return list.sort((a, b) => {
      const da = a.lastContactDate || '1900-01-01';
      const db = b.lastContactDate || '1900-01-01';
      return db.localeCompare(da);
    });
  },

  onSearch(val) {
    this.filter.search = val;
    this.render();
  },

  setGradeFilter(g) {
    this.filter.grade = g;
    this.render();
  },

  setStageFilter(s) {
    this.filter.stage = s;
    this.render();
  },

  // === 客户详情 ===
  showDetail(id) {
    const c = Storage.getCustomerById(id);
    if (!c) return;
    const reports = Storage.getReportsByCustomer(id).slice(0, 5);
    const days = daysDiff(c.lastContactDate);
    const progressPct = c.annualTarget > 0 ? Math.min(100, Math.round(c.currentProgress / c.annualTarget * 100)) : 0;
    const riskClass = c.churnRisk >= 60 ? 'high' : c.churnRisk >= 30 ? 'medium' : 'low';

    app.showModal(`
      <div class="flex-1 overflow-y-auto">
        <div class="p-4 border-b border-gray-100">
          <div class="flex justify-between items-start">
            <div>
              <h2 class="text-xl font-bold">${esc(c.name)}</h2>
              <p class="text-sm text-gray-500 mt-1">${esc(c.industry)} · ${esc(c.decisionMaker || '未设置决策人')}</p>
            </div>
            <div class="flex gap-1">
              <span class="tag tag-${c.grade.toLowerCase()}">${c.grade}级</span>
            </div>
          </div>

          <div class="flex gap-2 mt-3">
            <span class="stage-badge stage-${this._stageClass(c.stage)}">${esc(c.stage)}</span>
            <span class="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600">${esc(c.myRole || '未设角色')}</span>
          </div>
        </div>

        <div class="p-4">
          <div class="mb-4">
            <div class="flex justify-between text-sm mb-1">
              <span class="text-gray-500">年度目标完成度</span>
              <span class="font-semibold">${c.currentProgress}万 / ${c.annualTarget}万</span>
            </div>
            <div class="risk-bar h-2">
              <div class="risk-bar-fill ${riskClass}" style="width: ${progressPct}%"></div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 mb-4">
            <div class="bg-gray-50 rounded-lg p-3">
              <p class="text-xs text-gray-500">流失风险</p>
              <p class="text-lg font-bold ${riskClass === 'high' ? 'text-danger' : riskClass === 'medium' ? 'text-warning' : 'text-success'}">${c.churnRisk}%</p>
            </div>
            <div class="bg-gray-50 rounded-lg p-3">
              <p class="text-xs text-gray-500">未联系天数</p>
              <p class="text-lg font-bold ${days > 7 ? 'text-danger' : days > 3 ? 'text-warning' : 'text-gray-700'}">${days === 999 ? '-' : days + '天'}</p>
            </div>
          </div>

          <div class="bg-blue-50 rounded-lg p-3 mb-4">
            <p class="text-xs text-blue-600 font-medium mb-1">下一动作</p>
            <p class="text-sm text-blue-800">${esc(c.nextAction || '暂无计划')}</p>
            ${c.nextActionDate ? `<p class="text-xs text-blue-500 mt-1">计划日期: ${c.nextActionDate}</p>` : ''}
          </div>

          <h3 class="font-semibold text-sm mb-2 flex items-center gap-2">
            <svg class="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            最近跟进 (${reports.length})
          </h3>
          ${reports.length === 0 ? '<p class="text-sm text-gray-400 py-4 text-center">暂无跟进记录</p>' : `
            <div class="timeline">
              ${reports.map(r => `
                <div class="timeline-item ${r.id === reports[0].id ? 'active' : ''}">
                  <p class="text-xs text-gray-400">${r.date} · ${r.actionType}</p>
                  <p class="text-sm mt-0.5">${esc(r.content)}</p>
                  ${r.outcome ? `<p class="text-xs text-gray-500 mt-1">产出: ${esc(r.outcome)}</p>` : ''}
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>

      <div class="p-4 border-t border-gray-100 flex gap-3">
        <button class="btn btn-primary flex-1" onclick="Daily.showForm('${c.id}'); app.closeModal();">
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          写日报
        </button>
        <button class="btn btn-secondary flex-1" onclick="Customers.showEditForm('${c.id}');">
          <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
          编辑
        </button>
      </div>
    `);
  },

  // === 新建/编辑表单 ===
  showEditForm(id) {
    const c = id ? Storage.getCustomerById(id) : {};
    const isEdit = !!id;

    app.showModal(`
      <div class="flex-1 overflow-y-auto p-4">
        <h2 class="text-lg font-bold mb-4">${isEdit ? '编辑客户' : '新建客户'}</h2>
        <form id="customer-form" onsubmit="Customers.saveForm(event)">
          <input type="hidden" name="id" value="${c.id || ''}">

          <div class="form-group">
            <label class="form-label">客户名称 *</label>
            <input class="form-input" name="name" value="${esc(c.name || '')}" placeholder="公司全称" required>
          </div>

          <div class="form-group">
            <label class="form-label">所属行业</label>
            <input class="form-input" name="industry" value="${esc(c.industry || '')}" placeholder="如：互联网、制造业">
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="form-group">
              <label class="form-label">客户分级</label>
              <select class="form-input" name="grade">
                <option value="A" ${c.grade === 'A' ? 'selected' : ''}>A - 战略（>1000万）</option>
                <option value="B" ${c.grade === 'B' ? 'selected' : ''}>B - 核心（500-1000万）</option>
                <option value="C" ${c.grade === 'C' ? 'selected' : ''}>C - 潜力（<500万）</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">当前阶段</label>
              <select class="form-input" name="stage">
                <option value="初步接触" ${c.stage === '初步接触' ? 'selected' : ''}>初步接触</option>
                <option value="需求挖掘" ${c.stage === '需求挖掘' ? 'selected' : ''}>需求挖掘</option>
                <option value="方案确认" ${c.stage === '方案确认' ? 'selected' : ''}>方案确认</option>
                <option value="商务谈判" ${c.stage === '商务谈判' ? 'selected' : ''}>商务谈判</option>
                <option value="成交" ${c.stage === '成交' ? 'selected' : ''}>成交</option>
                <option value="流失" ${c.stage === '流失' ? 'selected' : ''}>流失</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="form-group">
              <label class="form-label">年度目标（万）</label>
              <input class="form-input" name="annualTarget" type="number" value="${c.annualTarget || ''}" placeholder="0">
            </div>
            <div class="form-group">
              <label class="form-label">当前进度（万）</label>
              <input class="form-input" name="currentProgress" type="number" value="${c.currentProgress || ''}" placeholder="0">
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">关键决策人</label>
            <input class="form-input" name="decisionMaker" value="${esc(c.decisionMaker || '')}" placeholder="姓名及职位">
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="form-group">
              <label class="form-label">我的角色</label>
              <select class="form-input" name="myRole">
                <option value="主导" ${c.myRole === '主导' ? 'selected' : ''}>主导</option>
                <option value="配合" ${c.myRole === '配合' ? 'selected' : ''}>配合</option>
                <option value="外围" ${c.myRole === '外围' ? 'selected' : ''}>外围</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">流失风险（%）</label>
              <input class="form-input" name="churnRisk" type="number" min="0" max="100" value="${c.churnRisk ?? 20}" placeholder="0-100">
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">风险信号</label>
            <input class="form-input" name="riskSignal" value="${esc(c.riskSignal || '')}" placeholder="如有异常请记录">
          </div>

          <div class="form-group">
            <label class="form-label">最后接触日</label>
            <input class="form-input" name="lastContactDate" type="date" value="${c.lastContactDate || ''}">
          </div>

          <div class="form-group">
            <label class="form-label">下一动作</label>
            <input class="form-input" name="nextAction" value="${esc(c.nextAction || '')}" placeholder="下一步计划做什么">
          </div>

          <div class="form-group">
            <label class="form-label">计划日期</label>
            <input class="form-input" name="nextActionDate" type="date" value="${c.nextActionDate || ''}">
          </div>
        </form>
      </div>

      <div class="p-4 border-t border-gray-100 flex gap-3">
        <button type="button" class="btn btn-secondary flex-1" onclick="app.closeModal()">取消</button>
        <button type="button" class="btn btn-primary flex-1" onclick="document.getElementById('customer-form').dispatchEvent(new Event('submit'))">保存</button>
      </div>
      ${isEdit ? `
        <div class="px-4 pb-4">
          <button type="button" class="btn btn-danger w-full text-sm" onclick="if(confirm('确定删除该客户？相关日报和待办也会被删除')){Storage.deleteCustomer('${c.id}');app.closeModal();Customers.render();}">删除客户</button>
        </div>
      ` : ''}
    `);
  },

  saveForm(e) {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      id: fd.get('id') || undefined,
      name: fd.get('name'),
      industry: fd.get('industry'),
      grade: fd.get('grade'),
      stage: fd.get('stage'),
      annualTarget: Number(fd.get('annualTarget')) || 0,
      currentProgress: Number(fd.get('currentProgress')) || 0,
      decisionMaker: fd.get('decisionMaker'),
      myRole: fd.get('myRole'),
      churnRisk: Number(fd.get('churnRisk')) || 0,
      riskSignal: fd.get('riskSignal'),
      lastContactDate: fd.get('lastContactDate'),
      nextAction: fd.get('nextAction'),
      nextActionDate: fd.get('nextActionDate')
    };
    Storage.saveCustomer(data);
    app.closeModal();
    this.render();
    app.showToast('保存成功');
  }
};

function esc(s) {
  if (!s) return '';
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
