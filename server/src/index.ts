import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import fs from 'fs';
import path from 'path';

const app = express();
app.use(cors({ origin: '*'}));
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' }
});

// simple JSON file persistence
const DATA_DIR = path.join(process.cwd(), 'server', 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

type DbShape = { exams: any[]; results: any[]; users: any[] };

function ensureDataFile(): DbShape {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      const initial: DbShape = { exams: [], results: [], users: [] };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const data = JSON.parse(raw) as DbShape;
    // Ensure users array exists for backward compatibility
    if (!data.users) {
      data.users = [];
    }
    return data;
  } catch {
    return { exams: [], results: [], users: [] };
  }
}

function saveDb(db: DbShape) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {}
}

let { exams, results, users } = ensureDataFile();

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  console.log('Total connected clients:', io.engine.clientsCount);
  
  socket.on('join', (room: string) => {
    socket.join(room);
    console.log(`Client ${socket.id} joined room: ${room}`);
    const roomSize = io.sockets.adapter.rooms.get(room)?.size || 0;
    console.log(`Room '${room}' now has ${roomSize} clients`);
  });
  
  socket.on('disconnect', (reason) => {
    console.log('Client disconnected:', socket.id, 'reason:', reason);
    console.log('Remaining connected clients:', io.engine.clientsCount);
  });
});

app.get('/health', (_, res) => res.json({ ok: true }));

app.get('/exams', (_, res) => {
  res.json({ exams });
});

app.post('/exams', (req, res) => {
  const exam = { ...req.body, id: Date.now().toString(), createdAt: new Date() };
  exams.push(exam);
  saveDb({ exams, results, users });
  io.emit('exam:new', exam);
  return res.status(201).json(exam);
});

app.put('/exams/:id', (req, res) => {
  const { id } = req.params;
  const idx = exams.findIndex(e => e.id === id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'Exam not found' });
  
  exams[idx] = { ...exams[idx], ...req.body };
  saveDb({ exams, results, users });
  io.emit('exam:updated', { id, exam: exams[idx] });
  return res.json({ ok: true, exam: exams[idx] });
});

app.delete('/exams/:id', (req, res) => {
  const { id } = req.params;
  const idx = exams.findIndex(e => e.id === id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'Not found' });
  
  // Find all results related to this exam
  const relatedResults = results.filter(r => r.examId === id);
  console.log(`Deleting exam ${id} and ${relatedResults.length} related results`);
  
  // Remove the exam
  const [removed] = exams.splice(idx, 1);
  
  // Remove all related results (cascade delete)
  const deletedResultIds: string[] = [];
  relatedResults.forEach(result => {
    const resultIdx = results.findIndex(r => r.id === result.id);
    if (resultIdx !== -1) {
      results.splice(resultIdx, 1);
      deletedResultIds.push(result.id);
    }
  });
  
  saveDb({ exams, results, users });
  
  // Broadcast exam deletion
  io.emit('exam:deleted', { id });
  
  // Broadcast each result deletion for real-time updates
  deletedResultIds.forEach(resultId => {
    console.log(`Broadcasting result deletion: ${resultId}`);
    io.emit('result:deleted', { id: resultId });
  });
  
  console.log(`Cascade delete completed. Deleted exam ${id} and ${deletedResultIds.length} results`);
  
  return res.json({ 
    ok: true, 
    removed, 
    deletedResults: deletedResultIds.length,
    deletedResultIds 
  });
});

app.post('/results', (req, res) => {
  const result = req.body;
  console.log('Received new result submission:', result.id, 'from user:', result.userName);
  
  results.push(result);
  saveDb({ exams, results, users });
  
  // Broadcast to both teachers and all connected clients
  console.log('Broadcasting result to teachers room and all clients');
  const teacherRoomSize = io.sockets.adapter.rooms.get('teachers')?.size || 0;
  console.log('Teachers room size:', teacherRoomSize);
  
  io.to('teachers').emit('result:new', result);
  io.emit('result:new', result); // Also broadcast to all clients for real-time updates
  
  console.log('Result broadcast completed');
  return res.status(201).json({ ok: true });
});

app.get('/results', (_, res) => {
  res.json({ results });
});

app.delete('/results/:id', (req, res) => {
  const { id } = req.params;
  const idx = results.findIndex(r => r.id === id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'Result not found' });
  const [removed] = results.splice(idx, 1);
  saveDb({ exams, results, users });
  io.emit('result:deleted', { id });
  return res.json({ ok: true, removed });
});

// Cleanup endpoint for orphaned results
app.post('/cleanup/orphaned-results', (req, res) => {
  console.log('Cleaning up orphaned results...');
  
  const examIds = new Set(exams.map(e => e.id));
  const orphanedResults = results.filter(r => !examIds.has(r.examId));
  
  console.log(`Found ${orphanedResults.length} orphaned results`);
  
  if (orphanedResults.length > 0) {
    // Remove orphaned results
    const orphanedIds = orphanedResults.map(r => r.id);
    results = results.filter(r => examIds.has(r.examId));
    
    saveDb({ exams, results, users });
    
    // Broadcast cleanup to all clients
    orphanedIds.forEach(resultId => {
      console.log(`Broadcasting orphaned result deletion: ${resultId}`);
      io.emit('result:deleted', { id: resultId });
    });
    
    console.log(`Cleanup completed. Removed ${orphanedResults.length} orphaned results`);
    
    return res.json({ 
      ok: true, 
      cleaned: orphanedResults.length, 
      orphanedIds 
    });
  } else {
    return res.json({ 
      ok: true, 
      cleaned: 0, 
      message: 'No orphaned results found' 
    });
  }
});
app.post('/users', (req, res) => {
  const userData = req.body;
  const existingUserIndex = users.findIndex(u => u.email === userData.email);
  
  if (existingUserIndex !== -1) {
    // Update existing user
    users[existingUserIndex] = { ...users[existingUserIndex], ...userData, updatedAt: new Date() };
    saveDb({ exams, results, users });
    return res.status(200).json({ ok: true, user: users[existingUserIndex], updated: true });
  } else {
    // Create new user
    const user = { ...userData, id: userData.id || Date.now().toString(), createdAt: new Date() };
    users.push(user);
    saveDb({ exams, results, users });
    return res.status(201).json({ ok: true, user, created: true });
  }
});

app.get('/users', (_, res) => {
  res.json({ users });
});

app.get('/users/stats', (_, res) => {
  const studentCount = users.filter(u => u.role === 'student').length;
  const teacherCount = users.filter(u => u.role === 'teacher').length;
  res.json({ 
    total: users.length,
    students: studentCount,
    teachers: teacherCount
  });
});

app.delete('/users/:id', (req, res) => {
  const { id } = req.params;
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'User not found' });
  
  const [removed] = users.splice(idx, 1);
  saveDb({ exams, results, users });
  
  console.log(`Deleted user: ${removed.name} (${removed.email})`);
  return res.json({ ok: true, removed });
});

const PORT = process.env.PORT || 8081;
httpServer.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
  console.log(`Current data state:`);
  console.log(`- Exams: ${exams.length}`);
  console.log(`- Results: ${results.length}`);
  console.log(`- Users: ${users.length}`);
});


