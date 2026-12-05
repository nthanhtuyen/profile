// Dán URL Web App sau khi deploy Google Apps Script vào đây
const GAS_WEB_APP_URL = "";

document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu();
  initContactForm();
  updateFooterYear();
});

// Tự động cập nhật năm hiện tại ở footer
function updateFooterYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
}

// Bật/tắt menu trên màn hình mobile
function initMobileMenu() {
  const toggleBtn = document.getElementById("menu-toggle");
  const nav = document.getElementById("primary-nav");
  if (!toggleBtn || !nav) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Đóng menu khi người dùng chọn một mục điều hướng
  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    });
  });
}

// Khởi tạo kiểm tra dữ liệu và gửi form liên hệ
function initContactForm() {
  const form = document.getElementById("contact-form");
  const submitBtn = document.getElementById("submit-btn");
  const statusEl = document.getElementById("form-status");
  if (!form || !submitBtn || !statusEl) return;

  const fields = {
    fullName: document.getElementById("fullName"),
    email: document.getElementById("email"),
    subject: document.getElementById("subject"),
    message: document.getElementById("message"),
  };

  // Xóa lỗi ngay khi người dùng bắt đầu sửa lại ô nhập
  ["fullName", "email", "message"].forEach((key) => {
    const input = fields[key];
    if (!input) return;
    input.addEventListener("input", () => setFieldError(input, ""));
  });

  form.addEventListener("submit", async (e) => {
    // Chặn hành vi tải lại trang mặc định của form
    e.preventDefault();
    setFormStatus(statusEl, "", "");

    const payload = {
      fullName: fields.fullName.value.trim(),
      email: fields.email.value.trim(),
      subject: fields.subject.value.trim(),
      message: fields.message.value.trim(),
    };

    if (!validateContactFields(fields, payload)) {
      setFormStatus(statusEl, "Vui lòng kiểm tra lại các trường đang báo lỗi.", "error");
      return;
    }

    // Nếu chưa gắn URL Google Apps Script thật, chỉ báo trạng thái kiểm tra hợp lệ trên UI
    if (!GAS_WEB_APP_URL) {
      setFormStatus(
        statusEl,
        "Dữ liệu hợp lệ. Hãy dán URL Google Apps Script vào biến GAS_WEB_APP_URL trong app.js để gửi thật.",
        "info"
      );
      return;
    }

    await sendContactToGAS(form, submitBtn, statusEl, payload);
  });
}

// Kiểm tra hợp lệ từng ô bắt buộc và hiển thị lỗi trực tiếp trên giao diện
function validateContactFields(fields, payload) {
  let isValid = true;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (payload.fullName.length < 2) {
    setFieldError(fields.fullName, "Vui lòng nhập họ tên (ít nhất 2 ký tự).");
    isValid = false;
  } else {
    setFieldError(fields.fullName, "");
  }

  if (!emailPattern.test(payload.email)) {
    setFieldError(fields.email, "Email chưa đúng định dạng.");
    isValid = false;
  } else {
    setFieldError(fields.email, "");
  }

  if (payload.message.length < 10) {
    setFieldError(fields.message, "Nội dung lời nhắn cần ít nhất 10 ký tự.");
    isValid = false;
  } else {
    setFieldError(fields.message, "");
  }

  return isValid;
}

function setFieldError(inputEl, message) {
  const errorEl = document.getElementById(`${inputEl.id}-error`);
  if (message) {
    inputEl.setAttribute("aria-invalid", "true");
    if (errorEl) errorEl.textContent = message;
  } else {
    inputEl.removeAttribute("aria-invalid");
    if (errorEl) errorEl.textContent = "";
  }
}

function setFormStatus(statusEl, message, type) {
  statusEl.className = "form-status";
  statusEl.textContent = message;
  if (type) {
    statusEl.classList.add(`is-${type}`);
  }
}

// Gửi dữ liệu sang Google Apps Script Web App bằng URLSearchParams để tránh lỗi CORS preflight
async function sendContactToGAS(form, submitBtn, statusEl, payload) {
  const defaultBtnText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = "Đang gửi...";
  setFormStatus(statusEl, "Đang gửi lời nhắn, vui lòng chờ...", "info");

  try {
    const bodyParams = new URLSearchParams({
      fullName: payload.fullName,
      email: payload.email,
      subject: payload.subject || "Liên hệ từ trang cá nhân",
      message: payload.message,
      submittedAt: new Date().toISOString(),
    });

    const response = await fetch(GAS_WEB_APP_URL, {
      method: "POST",
      body: bodyParams,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    setFormStatus(statusEl, "Cảm ơn bạn! Lời nhắn đã được gửi thành công.", "success");
    form.reset();
  } catch (error) {
    console.error("Lỗi gửi form tới Google Apps Script:", error);
    setFormStatus(
      statusEl,
      "Không thể gửi lúc này. Vui lòng thử lại sau ít phút.",
      "error"
    );
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = defaultBtnText;
  }
}
