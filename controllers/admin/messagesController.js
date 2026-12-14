// controllers/admin/messagesController.js
// Admin: gelen mesajlar

const Message = require('../../models/Message');

// GET /admin/messages
exports.list = async (req, res) => {
  const messages = await Message.getAll();
  res.render('admin/messages/list', {
    title: 'Mesajlar',
    messages,
    msg: req.query.msg || null
  });
};

// GET /admin/messages/:id — mesaj detay + otomatik okundu
exports.detail = async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).send('Mesaj bulunamadi');

  // Otomatik okundu isaretle
  if (!message.is_read) {
    await Message.markRead(message.id);
    message.is_read = 1;
  }

  res.render('admin/messages/detail', {
    title: `Mesaj: ${message.name}`,
    message
  });
};

// POST /admin/messages/:id/delete
exports.remove = async (req, res) => {
  await Message.delete(req.params.id);
  res.redirect('/admin/messages?msg=deleted');
};
