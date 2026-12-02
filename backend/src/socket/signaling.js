const rooms = new Map();

const initSignaling = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] Bağlandı: ${socket.id}`);

    socket.on('join-room', ({ roomId, userName, userId }) => {
      const room = rooms.get(roomId);
      console.log(`[Socket] join-room: ${roomId} | user: ${userName} | mevcut oda:`, room ? `host=${room.hostId}, guest=${room.guestId}` : 'YOK');

      if (!room) {
        rooms.set(roomId, {
          hostId: socket.id,
          hostUserId: userId,
          hostName: userName,
          guestId: null,
          guestName: null,
        });
        socket.join(roomId);
        socket.emit('room-created', { roomId, role: 'host' });
        console.log(`[Socket] Oda oluşturuldu: ${roomId} (host: ${userName})`);
      } else if (!room.guestId) {
        room.guestId = socket.id;
        room.guestUserId = userId;
        room.guestName = userName;
        socket.join(roomId);

        socket.emit('room-joined', { roomId, role: 'guest', hostName: room.hostName });
        socket.to(roomId).emit('guest-joined', { guestName: userName });
        console.log(`[Socket] Odaya katıldı: ${roomId} (misafir: ${userName}, host: ${room.hostName})`);
      } else {
        socket.emit('room-full', { roomId });
        console.log(`[Socket] Oda dolu: ${roomId}`);
      }
    });

    // ── MİSAFİR: odaya katıldı, host'a haber ver ─────────────────────────
    socket.on('guest-joined', ({ guestName }) => {
      console.log(`[Socket] Misafir katıldı: ${guestName}`);
      // Host'a sadece ismi bildir, offer için guest-ready bekle
      socket.to(roomId).emit('guest-joined', { guestName });
    });

    // ── MİSAFİR medyasını aldı → host'a offer üretmesi için sinyal ───────
    socket.on('guest-ready', ({ roomId: rid }) => {
      console.log(`[Socket] Misafir hazır: ${rid}`);
      socket.to(rid).emit('guest-ready');
    });

    socket.on('offer', ({ roomId, offer }) => {
      console.log(`[Socket] offer: ${roomId}`);
      socket.to(roomId).emit('offer', { offer });
    });

    socket.on('answer', ({ roomId, answer }) => {
      console.log(`[Socket] answer: ${roomId}`);
      socket.to(roomId).emit('answer', { answer });
    });

    socket.on('ice-candidate', ({ roomId, candidate }) => {
      socket.to(roomId).emit('ice-candidate', { candidate, fromId: socket.id });
    });

    socket.on('end-call', ({ roomId }) => {
      socket.to(roomId).emit('call-ended');
      rooms.delete(roomId);
      socket.leave(roomId);
      console.log(`[Socket] Görüşme bitti: ${roomId}`);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Ayrıldı: ${socket.id}`);
      for (const [roomId, room] of rooms.entries()) {
        if (room.hostId === socket.id || room.guestId === socket.id) {
          socket.to(roomId).emit('call-ended');
          rooms.delete(roomId);
          break;
        }
      }
    });
  });
};

module.exports = { initSignaling };
