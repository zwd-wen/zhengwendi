/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-26 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：AI 聊天页逻辑。
 * - 页面不直接持有任何 LLM API Key，全部调用交由 Supabase Edge Function `zheng-ai-chat`
 * - 会话历史通过 Supabase 只读策略读取，Edge Function 使用 service role 写入
 * - 会话 ID 保存在 localStorage，刷新后可继续对话
 */
(function () {
  'use strict';

  var ZHENG_SUPABASE_URL = 'https://dqsppxwetmqbwqsskiyl.supabase.co';
  var ZHENG_SUPABASE_KEY = 'sb_publishable_Iw4pZ9Q6T_edSyIjVB8tiw_Tkr__9cD';
  var ZHENG_FUNCTION_NAME = 'zheng-ai-chat';
  var ZHENG_TRANSCRIBE_FUNCTION = 'zheng-ai-transcribe';
  var ZHENG_TABLE = 'zheng_ai_chat_messages';
  var ZHENG_SESSION_KEY = 'zheng_ai_chat_session_id';
  var ZHENG_MAX_LENGTH = 2000;
  var ZHENG_MAX_RECORD_SECONDS = 60;

  var zhengClient = window.supabase.createClient(ZHENG_SUPABASE_URL, ZHENG_SUPABASE_KEY);
  var zhengState = {
    sessionId: '',
    pending: false,
    messageCount: 0
  };

  var zhengEl = function (zhengId) {
    return document.getElementById(zhengId);
  };

  /* ========== 工具 ========== */

  function zhengEscape(zhengValue) {
    return String(zhengValue == null ? '' : zhengValue)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function zhengTimeText(zhengValue) {
    var zhengDate = zhengValue ? new Date(zhengValue) : new Date();
    if (isNaN(zhengDate.getTime())) zhengDate = new Date();
    var zhengPad = function (zhengNum) {
      return String(zhengNum).padStart(2, '0');
    };
    return zhengPad(zhengDate.getHours()) + ':' + zhengPad(zhengDate.getMinutes());
  }

  function zhengToast(zhengMessage, zhengType) {
    var zhengLayer = zhengEl('zheng-chat-toast-layer');
    var zhengItem = document.createElement('div');
    zhengItem.className = 'zheng-chat-toast zheng-chat-toast--' + (zhengType || 'error');
    zhengItem.textContent = zhengMessage;
    zhengLayer.appendChild(zhengItem);
    window.setTimeout(function () {
      zhengItem.style.opacity = '0';
      zhengItem.style.transform = 'translateY(-8px)';
      zhengItem.style.transition = 'all 0.24s ease';
      window.setTimeout(function () {
        if (zhengItem.parentNode) zhengItem.parentNode.removeChild(zhengItem);
      }, 250);
    }, 3400);
  }

  function zhengCreateSessionId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (zhengChar) {
      var zhengRandom = Math.random() * 16 | 0;
      var zhengValue = zhengChar === 'x' ? zhengRandom : (zhengRandom & 0x3 | 0x8);
      return zhengValue.toString(16);
    });
  }

  function zhengGetSessionId() {
    var zhengStored = '';
    try {
      zhengStored = window.localStorage.getItem(ZHENG_SESSION_KEY) || '';
    } catch (zhengError) {
      console.warn('[zheng][AI聊天] localStorage 不可用：', zhengError);
    }
    if (!zhengStored) {
      zhengStored = zhengCreateSessionId();
      try {
        window.localStorage.setItem(ZHENG_SESSION_KEY, zhengStored);
      } catch (zhengError) {
        console.warn('[zheng][AI聊天] 会话ID无法持久化：', zhengError);
      }
    }
    return zhengStored;
  }

  function zhengUpdateSessionLabel() {
    zhengEl('zheng-chat-session').textContent = zhengState.sessionId.slice(0, 8) + '…';
  }

  /* 轻量 Markdown 渲染（先转义，再处理代码块、行内代码、加粗与列表） */
  function zhengRenderMarkdown(zhengText) {
    var zhengBlocks = [];
    var zhengEscaped = zhengEscape(zhengText).replace(/\r\n/g, '\n');

    zhengEscaped = zhengEscaped.replace(/```[a-zA-Z0-9_-]*\n?([\s\S]*?)```/g, function (zhengMatch, zhengCode) {
      zhengBlocks.push('<pre><code>' + zhengCode.replace(/^\n+|\n+$/g, '') + '</code></pre>');
      return '\u0000' + (zhengBlocks.length - 1) + '\u0000';
    });

    zhengEscaped = zhengEscaped
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');

    var zhengLines = zhengEscaped.split('\n');
    var zhengHtml = '';
    var zhengListType = '';
    var zhengListItems = [];

    function zhengFlushList() {
      if (!zhengListItems.length) return;
      var zhengTag = zhengListType === 'ol' ? 'ol' : 'ul';
      zhengHtml += '<' + zhengTag + '>' + zhengListItems.map(function (zhengItem) {
        return '<li>' + zhengItem + '</li>';
      }).join('') + '</' + zhengTag + '>';
      zhengListItems = [];
      zhengListType = '';
    }

    zhengLines.forEach(function (zhengLine) {
      var zhengTrimmed = zhengLine.trim();
      var zhengHolder = zhengTrimmed.match(/^\u0000(\d+)\u0000$/);

      if (zhengHolder) {
        zhengFlushList();
        zhengHtml += zhengBlocks[Number(zhengHolder[1])] || '';
        return;
      }

      if (!zhengTrimmed) {
        zhengFlushList();
        return;
      }

      var zhengUnordered = zhengTrimmed.match(/^[-*]\s+(.+)$/);
      var zhengOrdered = zhengTrimmed.match(/^\d+\.\s+(.+)$/);

      if (zhengUnordered) {
        if (zhengListType && zhengListType !== 'ul') zhengFlushList();
        zhengListType = 'ul';
        zhengListItems.push(zhengUnordered[1]);
        return;
      }

      if (zhengOrdered) {
        if (zhengListType && zhengListType !== 'ol') zhengFlushList();
        zhengListType = 'ol';
        zhengListItems.push(zhengOrdered[1]);
        return;
      }

      zhengFlushList();
      zhengHtml += '<p>' + zhengLine + '</p>';
    });

    zhengFlushList();

    // 清理空段落
    return zhengHtml.replace(/<p>\s*<\/p>/g, '') || '<p>' + zhengEscape(zhengText) + '</p>';
  }

  /* ========== 消息渲染 ========== */

  function zhengHideWelcome() {
    var zhengWelcome = zhengEl('zheng-chat-welcome');
    if (zhengWelcome) zhengWelcome.remove();
  }

  function zhengScrollToBottom() {
    var zhengMessages = zhengEl('zheng-chat-messages');
    zhengMessages.scrollTop = zhengMessages.scrollHeight;
  }

  function zhengAppendMessage(zhengRole, zhengContent, zhengOptions) {
    zhengHideWelcome();
    var zhengOptionsSafe = zhengOptions || {};
    var zhengMessages = zhengEl('zheng-chat-messages');
    var zhengRow = document.createElement('div');
    zhengRow.className = 'zheng-chat-row zheng-chat-row--' + (zhengRole === 'user' ? 'user' : 'assistant');

    var zhengAvatar = document.createElement('span');
    zhengAvatar.className = 'zheng-chat-row__avatar';
    zhengAvatar.textContent = zhengRole === 'user' ? '我' : '茶';

    var zhengMain = document.createElement('div');
    zhengMain.className = 'zheng-chat-row__main';

    var zhengBubble = document.createElement('div');
    zhengBubble.className = 'zheng-chat-bubble' + (zhengOptionsSafe.error ? ' zheng-chat-bubble--error' : '');
    zhengBubble.innerHTML = zhengRole === 'assistant'
      ? zhengRenderMarkdown(zhengContent)
      : '<p>' + zhengEscape(zhengContent).replace(/\n/g, '<br />') + '</p>';

    var zhengMeta = document.createElement('div');
    zhengMeta.className = 'zheng-chat-row__meta';
    zhengMeta.innerHTML = '<span>' + (zhengOptionsSafe.time || zhengTimeText()) + '</span>';

    if (zhengRole === 'assistant' && !zhengOptionsSafe.error) {
      var zhengCopy = document.createElement('button');
      zhengCopy.type = 'button';
      zhengCopy.className = 'zheng-chat-copy';
      zhengCopy.textContent = '复制';
      zhengCopy.addEventListener('click', function () {
        zhengCopyText(zhengContent);
      });
      zhengMeta.appendChild(zhengCopy);
    }

    zhengMain.appendChild(zhengBubble);
    zhengMain.appendChild(zhengMeta);
    zhengRow.appendChild(zhengAvatar);
    zhengRow.appendChild(zhengMain);
    zhengMessages.appendChild(zhengRow);
    zhengState.messageCount += 1;
    zhengScrollToBottom();
    return zhengRow;
  }

  function zhengCopyText(zhengText) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(zhengText).then(function () {
        zhengToast('已复制到剪贴板', 'success');
      }).catch(function () {
        zhengToast('复制失败，请手动选择文本');
      });
      return;
    }
    zhengToast('当前浏览器不支持自动复制');
  }

  function zhengShowTyping() {
    zhengHideWelcome();
    var zhengMessages = zhengEl('zheng-chat-messages');
    var zhengRow = document.createElement('div');
    zhengRow.className = 'zheng-chat-row zheng-chat-row--assistant';
    zhengRow.id = 'zheng-chat-typing';
    zhengRow.innerHTML = '<span class="zheng-chat-row__avatar">茶</span>'
      + '<div class="zheng-chat-row__main">'
      + '<div class="zheng-chat-bubble"><span class="zheng-chat-typing"><i></i><i></i><i></i></span></div>'
      + '</div>';
    zhengMessages.appendChild(zhengRow);
    zhengScrollToBottom();
  }

  function zhengRemoveTyping() {
    var zhengTyping = zhengEl('zheng-chat-typing');
    if (zhengTyping) zhengTyping.remove();
  }

  /* ========== 历史消息 ========== */

  function zhengLoadHistory() {
    zhengClient
      .from(ZHENG_TABLE)
      .select('zheng_role, zheng_content, zheng_created_at')
      .eq('zheng_session_id', zhengState.sessionId)
      .order('zheng_created_at', { ascending: true })
      .limit(100)
      .then(function (zhengResult) {
        if (zhengResult.error) {
          console.error('[zheng][AI聊天] 读取历史失败：', zhengResult.error);
          zhengToast('历史消息读取失败：' + zhengResult.error.message);
          return;
        }
        var zhengRows = zhengResult.data || [];
        if (!zhengRows.length) return;
        zhengRows.forEach(function (zhengRow) {
          zhengAppendMessage(zhengRow.zheng_role, zhengRow.zheng_content, {
            time: zhengTimeText(zhengRow.zheng_created_at)
          });
        });
        zhengScrollToBottom();
      })
      .catch(function (zhengError) {
        console.error('[zheng][AI聊天] 历史请求异常：', zhengError);
      });
  }

  /* ========== 发送 ========== */

  function zhengSetPending(zhengPending) {
    zhengState.pending = zhengPending;
    zhengEl('zheng-chat-send').disabled = zhengPending || !zhengEl('zheng-chat-input').value.trim();
    zhengEl('zheng-chat-input').setAttribute('aria-busy', zhengPending ? 'true' : 'false');
  }

  async function zhengParseInvokeError(zhengError) {
    try {
      if (zhengError && zhengError.context && typeof zhengError.context.json === 'function') {
        var zhengBody = await zhengError.context.json();
        if (zhengBody && zhengBody.msg) return zhengBody.msg;
      }
    } catch (zhengParseError) {
      console.warn('[zheng][AI聊天] 解析错误响应失败：', zhengParseError);
    }
    return (zhengError && zhengError.message) || '请求失败，请稍后重试';
  }

  async function zhengSendMessage() {
    var zhengInput = zhengEl('zheng-chat-input');
    var zhengText = zhengInput.value.trim();

    if (!zhengText || zhengState.pending) return;
    if (zhengText.length > ZHENG_MAX_LENGTH) {
      zhengToast('单条消息不能超过 ' + ZHENG_MAX_LENGTH + ' 字');
      return;
    }

    zhengInput.value = '';
    zhengInput.style.height = 'auto';
    zhengEl('zheng-chat-count').textContent = '0 / ' + ZHENG_MAX_LENGTH;
    zhengEl('zheng-chat-count').classList.remove('is-warn');

    zhengAppendMessage('user', zhengText);
    zhengSetPending(true);
    zhengShowTyping();

    try {
      var zhengResponse = await zhengClient.functions.invoke(ZHENG_FUNCTION_NAME, {
        body: {
          session_id: zhengState.sessionId,
          message: zhengText
        }
      });

      if (zhengResponse.error) {
        throw new Error(await zhengParseInvokeError(zhengResponse.error));
      }

      var zhengPayload = zhengResponse.data;
      if (!zhengPayload || zhengPayload.code !== 0) {
        throw new Error((zhengPayload && zhengPayload.msg) || '服务端返回异常');
      }

      var zhengReply = zhengPayload.data && zhengPayload.data.reply;
      if (!zhengReply) throw new Error('服务端未返回有效回复');

      zhengRemoveTyping();
      zhengAppendMessage('assistant', zhengReply);
    } catch (zhengError) {
      console.error('[zheng][AI聊天] 发送失败：', zhengError);
      zhengRemoveTyping();
      zhengAppendMessage('assistant', '发送失败：' + zhengError.message, { error: true });
      zhengToast(zhengError.message, 'error');
    } finally {
      zhengSetPending(false);
      zhengInput.focus();
    }
  }

  /* ========== 新对话 ========== */

  function zhengStartNewChat(zhengSilent) {
    zhengCancelRecording();
    zhengState.sessionId = zhengCreateSessionId();
    zhengState.messageCount = 0;
    try {
      window.localStorage.setItem(ZHENG_SESSION_KEY, zhengState.sessionId);
    } catch (zhengError) {
      console.warn('[zheng][AI聊天] 会话ID保存失败：', zhengError);
    }
    zhengUpdateSessionLabel();

    var zhengMessages = zhengEl('zheng-chat-messages');
    zhengMessages.innerHTML = '';

    var zhengWelcome = document.createElement('div');
    zhengWelcome.className = 'zheng-chat-welcome';
    zhengWelcome.id = 'zheng-chat-welcome';
    zhengWelcome.innerHTML = '<span class="zheng-chat-welcome__seal">茶</span>'
      + '<h1 class="zheng-chat-welcome__title">今天想聊点什么？</h1>'
      + '<p class="zheng-chat-welcome__desc">我是茶韵 AI 助手，可以陪你聊茶、聊技术，也聊日常。试试下面的问题，或直接在下方输入。</p>'
      + '<div class="zheng-chat-suggestions">'
      + '<button type="button" class="zheng-chat-suggestion" data-zheng-prompt="请用通俗的语言介绍中国六大茶类，并各举一个代表茶。">请用通俗的语言介绍中国六大茶类，并各举一个代表茶。</button>'
      + '<button type="button" class="zheng-chat-suggestion" data-zheng-prompt="冲泡绿茶、乌龙茶和普洱，水温与出汤时间分别有什么讲究？">冲泡绿茶、乌龙茶和普洱，水温与出汤时间分别有什么讲究？</button>'
      + '<button type="button" class="zheng-chat-suggestion" data-zheng-prompt="新手想入门喝茶，应该准备哪些基础茶具？">新手想入门喝茶，应该准备哪些基础茶具？</button>'
      + '<button type="button" class="zheng-chat-suggestion" data-zheng-prompt="用三句话介绍 Supabase Edge Function 的作用。">用三句话介绍 Supabase Edge Function 的作用。</button>'
      + '</div>';
    zhengMessages.appendChild(zhengWelcome);

    zhengEl('zheng-chat-input').value = '';
    zhengEl('zheng-chat-input').style.height = 'auto';
    zhengEl('zheng-chat-count').textContent = '0 / ' + ZHENG_MAX_LENGTH;
    zhengEl('zheng-chat-count').classList.remove('is-warn');
    zhengSetPending(false);

    if (!zhengSilent) zhengToast('已开始新对话', 'success');
    zhengEl('zheng-chat-messages').scrollTop = 0;
    zhengEl('zheng-chat-input').focus();
  }

  /* ========== 语音输入 ========== */

  var zhengRecorder = null;
  var zhengRecordStream = null;
  var zhengRecordChunks = [];
  var zhengRecordTimer = null;
  var zhengRecordSeconds = 0;
  var zhengRecordDiscard = false;

  function zhengSetRecordingUI(zhengActive) {
    var zhengMic = zhengEl('zheng-chat-mic');
    var zhengRecording = zhengEl('zheng-chat-recording');
    zhengMic.classList.toggle('is-recording', zhengActive);
    zhengMic.setAttribute('aria-label', zhengActive ? '结束录音' : '语音输入');
    zhengRecording.hidden = !zhengActive;
    if (!zhengActive) {
      zhengEl('zheng-chat-recording-time').textContent = '00:00';
    }
  }

  function zhengStopTracks() {
    if (zhengRecordStream) {
      zhengRecordStream.getTracks().forEach(function (zhengTrack) {
        zhengTrack.stop();
      });
      zhengRecordStream = null;
    }
  }

  function zhengCancelRecording() {
    zhengRecordDiscard = true;
    window.clearInterval(zhengRecordTimer);
    zhengRecordTimer = null;
    if (zhengRecorder && zhengRecorder.state !== 'inactive') {
      zhengRecorder.stop();
    }
    zhengSetRecordingUI(false);
  }

  /* 将浏览器录音（webm/mp4）解码为 16bit PCM WAV，提升转写接口兼容性 */
  async function zhengConvertToWav(zhengBlob) {
    var zhengAudioContext = new (window.AudioContext || window.webkitAudioContext)();
    var zhengBuffer = await zhengAudioContext.decodeAudioData(await zhengBlob.arrayBuffer());
    var zhengSamples = zhengBuffer.getChannelData(0);
    var zhengWav = new ArrayBuffer(44 + zhengSamples.length * 2);
    var zhengView = new DataView(zhengWav);

    function zhengWriteString(zhengOffset, zhengText) {
      for (var zhengIndex = 0; zhengIndex < zhengText.length; zhengIndex += 1) {
        zhengView.setUint8(zhengOffset + zhengIndex, zhengText.charCodeAt(zhengIndex));
      }
    }

    zhengWriteString(0, 'RIFF');
    zhengView.setUint32(4, 36 + zhengSamples.length * 2, true);
    zhengWriteString(8, 'WAVE');
    zhengWriteString(12, 'fmt ');
    zhengView.setUint32(16, 16, true);
    zhengView.setUint16(20, 1, true);
    zhengView.setUint16(22, 1, true);
    zhengView.setUint32(24, zhengBuffer.sampleRate, true);
    zhengView.setUint32(28, zhengBuffer.sampleRate * 2, true);
    zhengView.setUint16(32, 2, true);
    zhengView.setUint16(34, 16, true);
    zhengWriteString(36, 'data');
    zhengView.setUint32(40, zhengSamples.length * 2, true);

    var zhengOffset = 44;
    for (var zhengSampleIndex = 0; zhengSampleIndex < zhengSamples.length; zhengSampleIndex += 1) {
      var zhengSample = Math.max(-1, Math.min(1, zhengSamples[zhengSampleIndex]));
      zhengView.setInt16(zhengOffset, zhengSample < 0 ? zhengSample * 0x8000 : zhengSample * 0x7FFF, true);
      zhengOffset += 2;
    }

    if (zhengAudioContext.close) {
      zhengAudioContext.close().catch(function () {});
    }
    return new Blob([zhengWav], { type: 'audio/wav' });
  }

  async function zhengTranscribe(zhengBlob) {
    if (!zhengBlob || !zhengBlob.size) {
      zhengToast('没有录到声音，请重试');
      return;
    }

    zhengToast('正在转写语音，请稍候…', 'success');

    var zhengUpload = zhengBlob;
    try {
      zhengUpload = await zhengConvertToWav(zhengBlob);
    } catch (zhengConvertError) {
      console.warn('[zheng][AI聊天] 音频转 WAV 失败，使用原始格式：', zhengConvertError);
    }

    var zhengForm = new FormData();
    var zhengExt = zhengUpload.type.indexOf('wav') > -1 ? 'wav'
      : (zhengUpload.type.indexOf('mp4') > -1 ? 'mp4' : 'webm');
    zhengForm.append('file', zhengUpload, 'voice.' + zhengExt);

    try {
      var zhengResponse = await fetch(
        ZHENG_SUPABASE_URL + '/functions/v1/' + ZHENG_TRANSCRIBE_FUNCTION,
        {
          method: 'POST',
          headers: {
            apikey: ZHENG_SUPABASE_KEY,
            Authorization: 'Bearer ' + ZHENG_SUPABASE_KEY
          },
          body: zhengForm
        }
      );

      var zhengBody = await zhengResponse.json().catch(function () {
        return null;
      });

      if (!zhengResponse.ok || !zhengBody || zhengBody.code !== 0) {
        throw new Error((zhengBody && zhengBody.msg) || '转写服务返回 ' + zhengResponse.status);
      }

      var zhengText = zhengBody.data && zhengBody.data.text;
      if (!zhengText) throw new Error('转写结果为空');

      var zhengInput = zhengEl('zheng-chat-input');
      zhengInput.value = zhengInput.value.trim()
        ? zhengInput.value.trim() + ' ' + zhengText
        : zhengText;
      zhengInput.dispatchEvent(new Event('input'));
      zhengInput.focus();
      zhengToast('语音转写完成', 'success');
    } catch (zhengError) {
      console.error('[zheng][AI聊天] 语音转写失败：', zhengError);
      zhengToast('语音转写失败：' + zhengError.message);
    }
  }

  async function zhengStartRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      zhengToast('当前浏览器不支持录音，请更换 Chrome / Edge');
      return;
    }

    try {
      zhengRecordStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (zhengError) {
      console.error('[zheng][AI聊天] 麦克风授权失败：', zhengError);
      zhengToast('无法访问麦克风，请检查浏览器权限');
      return;
    }

    var zhengMime = '';
    if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
      zhengMime = 'audio/webm;codecs=opus';
    } else if (MediaRecorder.isTypeSupported('audio/webm')) {
      zhengMime = 'audio/webm';
    } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
      zhengMime = 'audio/mp4';
    }

    try {
      zhengRecorder = zhengMime
        ? new MediaRecorder(zhengRecordStream, { mimeType: zhengMime })
        : new MediaRecorder(zhengRecordStream);
    } catch (zhengError) {
      console.error('[zheng][AI聊天] 创建录音器失败：', zhengError);
      zhengStopTracks();
      zhengToast('无法创建录音器：' + zhengError.message);
      return;
    }

    zhengRecordChunks = [];
    zhengRecordDiscard = false;
    zhengRecordSeconds = 0;

    zhengRecorder.addEventListener('dataavailable', function (zhengEvent) {
      if (zhengEvent.data && zhengEvent.data.size) {
        zhengRecordChunks.push(zhengEvent.data);
      }
    });

    zhengRecorder.addEventListener('stop', function () {
      var zhengType = (zhengRecorder && zhengRecorder.mimeType) || 'audio/webm';
      zhengStopTracks();
      zhengSetRecordingUI(false);
      if (zhengRecordDiscard) {
        zhengRecordChunks = [];
        return;
      }
      var zhengBlob = new Blob(zhengRecordChunks, { type: zhengType });
      zhengRecordChunks = [];
      zhengTranscribe(zhengBlob);
    });

    zhengRecorder.start();
    zhengSetRecordingUI(true);
    zhengEl('zheng-chat-recording-time').textContent = '00:00';

    zhengRecordTimer = window.setInterval(function () {
      zhengRecordSeconds += 1;
      var zhengPad = function (zhengNum) {
        return String(zhengNum).padStart(2, '0');
      };
      zhengEl('zheng-chat-recording-time').textContent = zhengPad(Math.floor(zhengRecordSeconds / 60))
        + ':' + zhengPad(zhengRecordSeconds % 60);
      if (zhengRecordSeconds >= ZHENG_MAX_RECORD_SECONDS) {
        zhengToast('单次录音最长 ' + ZHENG_MAX_RECORD_SECONDS + ' 秒', 'success');
        zhengStopRecording();
      }
    }, 1000);
  }

  function zhengStopRecording() {
    window.clearInterval(zhengRecordTimer);
    zhengRecordTimer = null;
    if (zhengRecorder && zhengRecorder.state !== 'inactive') {
      zhengRecorder.stop();
    } else {
      zhengStopTracks();
      zhengSetRecordingUI(false);
    }
  }

  /* ========== 事件绑定 ========== */

  var zhengInputEl = zhengEl('zheng-chat-input');

  zhengInputEl.addEventListener('input', function () {
    var zhengValue = zhengInputEl.value;
    zhengEl('zheng-chat-count').textContent = zhengValue.length + ' / ' + ZHENG_MAX_LENGTH;
    zhengEl('zheng-chat-count').classList.toggle('is-warn', zhengValue.length > ZHENG_MAX_LENGTH * 0.9);
    zhengEl('zheng-chat-send').disabled = zhengState.pending || !zhengValue.trim();
    zhengInputEl.style.height = 'auto';
    zhengInputEl.style.height = Math.min(zhengInputEl.scrollHeight, 150) + 'px';
  });

  zhengInputEl.addEventListener('focus', function () {
    zhengEl('zheng-chat-inputwrap').classList.add('is-focus');
  });

  zhengInputEl.addEventListener('blur', function () {
    zhengEl('zheng-chat-inputwrap').classList.remove('is-focus');
  });

  zhengInputEl.addEventListener('keydown', function (zhengEvent) {
    if (zhengEvent.key !== 'Enter' || zhengEvent.shiftKey) return;
    if (zhengEvent.isComposing) return;
    zhengEvent.preventDefault();
    zhengSendMessage();
  });

  zhengEl('zheng-chat-form').addEventListener('submit', function (zhengEvent) {
    zhengEvent.preventDefault();
    zhengSendMessage();
  });

  zhengEl('zheng-chat-mic').addEventListener('click', function () {
    if (zhengRecorder && zhengRecorder.state === 'recording') {
      zhengStopRecording();
    } else {
      zhengStartRecording();
    }
  });

  zhengEl('zheng-chat-new').addEventListener('click', function () {
    zhengStartNewChat(false);
  });

  zhengEl('zheng-chat-new-mobile').addEventListener('click', function () {
    zhengStartNewChat(false);
  });

  zhengEl('zheng-chat-messages').addEventListener('click', function (zhengEvent) {
    var zhengSuggestion = zhengEvent.target.closest('[data-zheng-prompt]');
    if (!zhengSuggestion) return;
    zhengInputEl.value = zhengSuggestion.getAttribute('data-zheng-prompt');
    zhengInputEl.dispatchEvent(new Event('input'));
    zhengSendMessage();
  });

  /* ========== 初始化 ========== */

  zhengState.sessionId = zhengGetSessionId();
  zhengUpdateSessionLabel();
  zhengEl('zheng-chat-messages').scrollTop = 0;
  zhengLoadHistory();
  window.addEventListener('beforeunload', zhengStopTracks);
  console.log('[zheng][AI聊天] 初始化完成，会话：' + zhengState.sessionId + '，函数：' + ZHENG_FUNCTION_NAME);
})();
