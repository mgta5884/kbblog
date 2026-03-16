const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
require('dotenv').config();

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
  DeleteCommand,
} = require('@aws-sdk/lib-dynamodb');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:3000',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error(`CORS: origin ${origin} is not allowed`));
  },
  credentials: true,
}));

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });
const generalLimiter = rateLimit({ windowMs: 60 * 1000, max: 120, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth', authLimiter);
app.use('/api', generalLimiter);

app.use(express.json({ limit: '1mb' }));

const JWT_SECRET = process.env.JWT_SECRET || 'kbblog-dev-secret-change-in-prod';

const dynamoClient = new DynamoDBClient({
  region: process.env.AWS_REGION || 'ap-northeast-1',
  ...(process.env.AWS_ACCESS_KEY_ID && {
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  }),
});
const docClient = DynamoDBDocumentClient.from(dynamoClient, {
  marshallOptions: { removeUndefinedValues: true },
});

const TABLES = {
  USERS:    'kbblog-users',
  ARTICLES: 'kbblog-articles',
};

// ─── Auth middleware ───────────────────────────────────────────
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: '認証が必要です' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'トークンが無効または期限切れです' });
  }
}

// ─── Helper ───────────────────────────────────────────────────
function generateExcerpt(html = '', length = 200) {
  return html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, length);
}

// ─── Auth: Register ───────────────────────────────────────────
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, displayName, password } = req.body;
    if (!username || !password || !displayName)
      return res.status(400).json({ error: 'username, displayName, passwordは必須です' });
    if (password.length < 6)
      return res.status(400).json({ error: 'パスワードは6文字以上にしてください' });

    // Check duplicate username
    const existing = await docClient.send(new ScanCommand({
      TableName: TABLES.USERS,
      FilterExpression: 'username = :u',
      ExpressionAttributeValues: { ':u': username.toLowerCase() },
    }));
    if (existing.Items?.length > 0)
      return res.status(409).json({ error: 'このユーザー名はすでに使われています' });

    const userId = crypto.randomUUID();
    const hashed = await bcrypt.hash(password, 10);
    await docClient.send(new PutCommand({
      TableName: TABLES.USERS,
      Item: {
        userId,
        username: username.toLowerCase(),
        displayName,
        passwordHash: hashed,
        createdAt: new Date().toISOString(),
      },
    }));

    const token = jwt.sign({ userId, username: username.toLowerCase(), displayName }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { userId, username: username.toLowerCase(), displayName } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Auth: Login ──────────────────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ error: 'username, passwordは必須です' });

    const result = await docClient.send(new ScanCommand({
      TableName: TABLES.USERS,
      FilterExpression: 'username = :u',
      ExpressionAttributeValues: { ':u': username.toLowerCase() },
    }));
    const user = result.Items?.[0];
    if (!user || !(await bcrypt.compare(password, user.passwordHash)))
      return res.status(401).json({ error: 'ユーザー名またはパスワードが正しくありません' });

    const token = jwt.sign({ userId: user.userId, username: user.username, displayName: user.displayName }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { userId: user.userId, username: user.username, displayName: user.displayName } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Auth: Me ─────────────────────────────────────────────────
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const result = await docClient.send(new GetCommand({
      TableName: TABLES.USERS,
      Key: { userId: req.user.userId },
    }));
    if (!result.Item) return res.status(404).json({ error: 'ユーザーが見つかりません' });
    const { passwordHash, ...user } = result.Item;
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: List (public) ──────────────────────────────────
app.get('/api/articles', async (req, res) => {
  try {
    const { tag, author } = req.query;
    let FilterExpression = '#s = :pub';
    let ExpressionAttributeNames = { '#s': 'status' };
    let ExpressionAttributeValues = { ':pub': 'published' };

    if (tag) {
      FilterExpression += ' AND contains(tags, :tag)';
      ExpressionAttributeValues[':tag'] = tag;
    }
    if (author) {
      FilterExpression += ' AND userId = :uid';
      ExpressionAttributeValues[':uid'] = author;
    }

    const result = await docClient.send(new ScanCommand({
      TableName: TABLES.ARTICLES,
      FilterExpression,
      ExpressionAttributeNames,
      ExpressionAttributeValues,
    }));
    const articles = (result.Items || [])
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(({ body, likedBy, ...rest }) => rest); // body・likedByは一覧では返さない

    res.json({ articles });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: My articles (auth) ────────────────────────────
app.get('/api/articles/me', authMiddleware, async (req, res) => {
  try {
    const result = await docClient.send(new ScanCommand({
      TableName: TABLES.ARTICLES,
      FilterExpression: 'userId = :uid',
      ExpressionAttributeValues: { ':uid': req.user.userId },
    }));
    const articles = (result.Items || [])
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(({ body, likedBy, ...rest }) => rest);
    res.json({ articles });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: Get single (public) ───────────────────────────
app.get('/api/articles/:articleId', async (req, res) => {
  try {
    const result = await docClient.send(new GetCommand({
      TableName: TABLES.ARTICLES,
      Key: { articleId: req.params.articleId },
    }));
    if (!result.Item) return res.status(404).json({ error: '記事が見つかりません' });
    if (result.Item.status !== 'published') return res.status(404).json({ error: '記事が見つかりません' });
    res.json(result.Item);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: Get single for edit (auth, own) ───────────────
app.get('/api/articles/:articleId/edit', authMiddleware, async (req, res) => {
  try {
    const result = await docClient.send(new GetCommand({
      TableName: TABLES.ARTICLES,
      Key: { articleId: req.params.articleId },
    }));
    if (!result.Item) return res.status(404).json({ error: '記事が見つかりません' });
    if (result.Item.userId !== req.user.userId) return res.status(403).json({ error: '権限がありません' });
    res.json(result.Item);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: Create (auth) ──────────────────────────────────
app.post('/api/articles', authMiddleware, async (req, res) => {
  try {
    const { title, body, status = 'draft', thumbnailUrl, tags = [] } = req.body;
    if (!title) return res.status(400).json({ error: 'タイトルは必須です' });

    const articleId = crypto.randomUUID();
    const now = new Date().toISOString();
    const item = {
      articleId,
      userId: req.user.userId,
      displayName: req.user.displayName,
      title,
      body: body || '',
      excerpt: generateExcerpt(body),
      status,
      thumbnailUrl: thumbnailUrl || null,
      tags: Array.isArray(tags) ? tags : [],
      likeCount: 0,
      likedBy: [],
      createdAt: now,
      updatedAt: now,
    };
    await docClient.send(new PutCommand({ TableName: TABLES.ARTICLES, Item: item }));
    res.status(201).json(item);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: Update (auth, own) ────────────────────────────
app.put('/api/articles/:articleId', authMiddleware, async (req, res) => {
  try {
    const { articleId } = req.params;
    const existing = await docClient.send(new GetCommand({ TableName: TABLES.ARTICLES, Key: { articleId } }));
    if (!existing.Item) return res.status(404).json({ error: '記事が見つかりません' });
    if (existing.Item.userId !== req.user.userId) return res.status(403).json({ error: '権限がありません' });

    const { title, body, status, thumbnailUrl, tags } = req.body;
    const now = new Date().toISOString();
    await docClient.send(new UpdateCommand({
      TableName: TABLES.ARTICLES,
      Key: { articleId },
      UpdateExpression: 'SET title = :t, body = :b, #s = :s, thumbnailUrl = :tu, tags = :tg, excerpt = :ex, updatedAt = :ua',
      ExpressionAttributeNames: { '#s': 'status' },
      ExpressionAttributeValues: {
        ':t':  title ?? existing.Item.title,
        ':b':  body ?? existing.Item.body,
        ':s':  status ?? existing.Item.status,
        ':tu': thumbnailUrl !== undefined ? (thumbnailUrl || null) : existing.Item.thumbnailUrl,
        ':tg': Array.isArray(tags) ? tags : existing.Item.tags,
        ':ex': generateExcerpt(body ?? existing.Item.body),
        ':ua': now,
      },
    }));
    const updated = await docClient.send(new GetCommand({ TableName: TABLES.ARTICLES, Key: { articleId } }));
    res.json(updated.Item);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: Delete (auth, own) ────────────────────────────
app.delete('/api/articles/:articleId', authMiddleware, async (req, res) => {
  try {
    const { articleId } = req.params;
    const existing = await docClient.send(new GetCommand({ TableName: TABLES.ARTICLES, Key: { articleId } }));
    if (!existing.Item) return res.status(404).json({ error: '記事が見つかりません' });
    if (existing.Item.userId !== req.user.userId) return res.status(403).json({ error: '権限がありません' });
    await docClient.send(new DeleteCommand({ TableName: TABLES.ARTICLES, Key: { articleId } }));
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Articles: Like toggle (auth) ────────────────────────────
app.post('/api/articles/:articleId/like', authMiddleware, async (req, res) => {
  try {
    const { articleId } = req.params;
    const userId = req.user.userId;
    const existing = await docClient.send(new GetCommand({ TableName: TABLES.ARTICLES, Key: { articleId } }));
    if (!existing.Item) return res.status(404).json({ error: '記事が見つかりません' });

    const likedBy = existing.Item.likedBy || [];
    const alreadyLiked = likedBy.includes(userId);
    const newList = alreadyLiked ? likedBy.filter(id => id !== userId) : [...likedBy, userId];
    const newCount = Math.max(0, (existing.Item.likeCount || 0) + (alreadyLiked ? -1 : 1));

    await docClient.send(new UpdateCommand({
      TableName: TABLES.ARTICLES,
      Key: { articleId },
      UpdateExpression: 'SET likedBy = :l, likeCount = :c',
      ExpressionAttributeValues: { ':l': newList, ':c': newCount },
    }));
    res.json({ liked: !alreadyLiked, likeCount: newCount });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── Health ───────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ ok: true }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`KBblog server running on port ${PORT}`));
