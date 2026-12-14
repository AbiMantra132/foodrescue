import dns from 'node:dns';
import { MongoClient } from 'mongodb';

// Gunakan DNS publik agar query SRV mongodb+srv:// tidak gagal di resolver ISP/Windows lokal.
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function getOrCreateSession(db, payload) {
  const sessions = db.collection('chat_sessions');
  const existing = await sessions.findOne(
    { user_id: payload.user_id, role: payload.role },
    { sort: { last_active_at: -1 } }
  );

  if (existing) {
    return existing;
  }

  const now = new Date();
  const doc = {
    user_id: payload.user_id,
    role: payload.role,
    assistant_type: payload.assistant_type,
    model_used: payload.model_used,
    current_intent: 'idle',
    draft_data: {},
    last_active_at: now,
    created_at: now,
    updated_at: now,
  };

  const result = await sessions.insertOne(doc);
  return { ...doc, _id: result.insertedId };
}

function formatMessage(doc) {
  const item = {
    id: String(doc._id),
    sender: doc.sender,
    message: doc.message,
    role: doc.role,
    assistant_type: doc.assistant_type,
    created_at: doc.created_at instanceof Date ? doc.created_at.toISOString() : doc.created_at,
  };

  if (doc.sender === 'assistant') {
    item.tool_called = doc.tool_called ?? null;
    item.model_used = doc.model_used ?? null;
  }

  return item;
}

async function main() {
  const raw = await readStdin();
  const payload = JSON.parse(raw || '{}');
  const { action, uri, database } = payload;

  if (!uri || !database) {
    throw new Error('Missing MongoDB uri or database');
  }

  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
  });

  try {
    await client.connect();
    const db = client.db(database);

    if (action === 'ping') {
      await db.command({ ping: 1 });
      process.stdout.write(JSON.stringify({ ok: true, database }));
      return;
    }

    if (action === 'history') {
      const session = await getOrCreateSession(db, payload);
      const limit = Math.max(1, Math.min(100, Number(payload.limit) || 40));
      const docs = await db
        .collection('chat_messages')
        .find({ session_id: String(session._id), role: payload.role })
        .sort({ created_at: -1 })
        .limit(limit)
        .toArray();

      const messages = docs.reverse().map(formatMessage);
      process.stdout.write(JSON.stringify({ ok: true, messages }));
      return;
    }

    if (action === 'append') {
      const session = await getOrCreateSession(db, payload);
      const now = new Date();
      const botTime = new Date(now.getTime() + 1);

      await db.collection('chat_sessions').updateOne(
        { _id: session._id },
        {
          $set: {
            model_used: payload.model_used,
            last_active_at: botTime,
            updated_at: botTime,
          },
        }
      );

      const userDoc = {
        session_id: String(session._id),
        user_id: payload.user_id,
        role: payload.role,
        assistant_type: payload.assistant_type,
        sender: 'user',
        message: payload.user_message,
        model_used: payload.model_used,
        created_at: now,
        updated_at: now,
      };

      const botDoc = {
        session_id: String(session._id),
        user_id: payload.user_id,
        role: payload.role,
        assistant_type: payload.assistant_type,
        sender: 'assistant',
        message: payload.assistant_reply,
        tool_called: payload.tool_called ?? null,
        model_used: payload.model_used,
        meta: payload.meta ?? {},
        created_at: botTime,
        updated_at: botTime,
      };

      const messagesCol = db.collection('chat_messages');
      const userRes = await messagesCol.insertOne(userDoc);
      const botRes = await messagesCol.insertOne(botDoc);

      process.stdout.write(
        JSON.stringify({
          ok: true,
          entries: [
            formatMessage({ ...userDoc, _id: userRes.insertedId }),
            formatMessage({ ...botDoc, _id: botRes.insertedId }),
          ],
        })
      );
      return;
    }

    if (action === 'reset') {
      const sessionsCol = db.collection('chat_sessions');
      const session = await sessionsCol.findOne({
        user_id: payload.user_id,
        role: payload.role,
      });

      if (session) {
        await db.collection('chat_messages').deleteMany({ session_id: String(session._id) });
        await sessionsCol.deleteOne({ _id: session._id });
      }

      process.stdout.write(JSON.stringify({ ok: true }));
      return;
    }

    throw new Error(`Unknown action: ${action}`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  process.stderr.write(err?.message || String(err));
  process.exit(1);
});
