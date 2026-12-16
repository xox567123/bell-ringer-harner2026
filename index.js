const supabaseUrl = window.SUPABASE?.url;
const supabaseAnonKey = window.SUPABASE?.anonKey;

const statusMessage = document.getElementById("status");
const bellringerElement = document.getElementById("bellringer");
const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-button");
const setForm = document.getElementById("set-form");
const saveButton = document.getElementById("save-button");
const logoutButton = document.getElementById("logout-button");
const newBellringerInput = document.getElementById("new-bellringer");
const configIsComplete =
  typeof supabaseUrl === "string" &&
  supabaseUrl.startsWith("https://") &&
  typeof supabaseAnonKey === "string" &&
  supabaseAnonKey.length > 0;

function showStatus(message) {
  statusMessage.textContent = message;
}

if (!configIsComplete) {
  bellringerElement.textContent = "Supabase setup is required before prompts can sync.";
  showStatus("Set the SUPABASE Actions variable to enable live sync.");
} else if (!window.supabase) {
  bellringerElement.textContent = "Could not load the Supabase service.";
  showStatus("Supabase failed to load. Check your connection and reload the page.");
} else {
  const client = window.supabase.createClient(supabaseUrl, supabaseAnonKey);
  let latestUpdatedAt = 0;

  function displayPrompt(record) {
    const updatedAt = Date.parse(record.updated_at);
    if (Number.isFinite(updatedAt) && updatedAt < latestUpdatedAt) return;
    if (Number.isFinite(updatedAt)) latestUpdatedAt = updatedAt;
    bellringerElement.textContent = record.text;
  }

  async function loadBellringer() {
    const { data, error } = await client
      .from("bellringer")
      .select("text, updated_at")
      .eq("id", true)
      .single();

    if (error) {
      bellringerElement.textContent = "The bell ringer could not be loaded.";
      showStatus(`Sync error: ${error.message}`);
      return;
    }

    displayPrompt(data);
    showStatus("Live sync is on.");
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginButton.disabled = true;
    showStatus("Signing in…");

    try {
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      loginForm.reset();
    } catch (error) {
      showStatus(`Sign-in failed: ${error.message}`);
    } finally {
      loginButton.disabled = false;
    }
  });

  setForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = newBellringerInput.value.trim();
    if (!text) {
      newBellringerInput.focus();
      return;
    }

    saveButton.disabled = true;
    showStatus("Publishing prompt…");

    try {
      const { error } = await client
        .from("bellringer")
        .update({ text })
        .eq("id", true);
      if (error) throw error;
      newBellringerInput.value = "";
      showStatus("Prompt published and syncing to all devices.");
    } catch (error) {
      showStatus(`Could not publish prompt: ${error.message}`);
    } finally {
      saveButton.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      showStatus("Signed out. Live sync is on.");
    } catch (error) {
      showStatus(`Could not sign out: ${error.message}`);
    }
  });

  client
    .channel("bellringer-live")
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "bellringer", filter: "id=eq.true" },
      (payload) => {
        displayPrompt(payload.new);
        showStatus("Live sync is on.");
      },
    )
    .subscribe((status, error) => {
      if (status === "SUBSCRIBED") {
        showStatus("Live sync is on.");
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        showStatus(`Live sync connection failed${error ? `: ${error.message}` : "."}`);
      }
    });

  client.auth.onAuthStateChange((_event, session) => {
    loginForm.hidden = Boolean(session);
    setForm.hidden = !session;
  });

  loadBellringer();
}
