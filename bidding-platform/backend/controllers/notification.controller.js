const UserNotification = require('../models/UserNotification');
const User = require('../models/User');

// Create and send notifications
exports.createNotification = async (req, res) => {
    try {
        const { userId, type, title, message, auctionId, orderId, actionUrl } = req.body;
        
        const notification = new UserNotification({
            userId,
            type,
            title,
            message,
            auctionId,
            orderId,
            actionUrl,
            icon: getIconForType(type),
            priority: getPriorityForType(type)
        });
        
        await notification.save();
        
        // Emit real-time notification via Socket.io (if connected)
        if (global.io) {
            global.io.to(`user_${userId}`).emit('notification', notification);
        }
        
        res.json({ message: 'Notification created', notification });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Get user's notifications
exports.getUserNotifications = async (req, res) => {
    try {
        const userId = req.user.id;
        const { limit = 20, read = null } = req.query;
        
        let query = { userId };
        if (read !== null) query.read = read === 'true';
        
        const notifications = await UserNotification.find(query)
            .sort({ createdAt: -1 })
            .limit(parseInt(limit));
        
        const unreadCount = await UserNotification.countDocuments({
            userId,
            read: false
        });
        
        res.json({
            notifications,
            unreadCount,
            total: notifications.length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;
        
        const notification = await UserNotification.findByIdAndUpdate(
            notificationId,
            { read: true, readAt: new Date() },
            { new: true }
        );
        
        res.json({ message: 'Notification marked as read', notification });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mark all as read
exports.markAllAsRead = async (req, res) => {
    try {
        const userId = req.user.id;
        
        await UserNotification.updateMany(
            { userId, read: false },
            { read: true, readAt: new Date() }
        );
        
        res.json({ message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Notification preferences
exports.updateNotificationPreferences = async (req, res) => {
    try {
        const userId = req.user.id;
        const { preferences } = req.body;
        
        const user = await User.findByIdAndUpdate(
            userId,
            { notificationPreferences: preferences },
            { new: true }
        );
        
        res.json({ message: 'Preferences updated', preferences: user.notificationPreferences });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Helper functions
function getIconForType(type) {
    const icons = {
        'outbid': '📈',
        'auction-ending': '⏰',
        'auction-won': '🏆',
        'auction-lost': '😔',
        'payment-received': '💳',
        'delivery-confirmed': '📦',
        'rating-received': '⭐',
        'dispute-opened': '⚠️',
        'seller-verified': '✓',
        'new-watchlist-item': '👁️',
        'price-alert': '💰',
        'chat-message': '💬',
        'system-alert': '🔔'
    };
    return icons[type] || '📌';
}

function getPriorityForType(type) {
    if (['auction-won', 'dispute-opened', 'seller-verified'].includes(type)) return 'high';
    if (['outbid', 'auction-ending', 'payment-received'].includes(type)) return 'medium';
    return 'low';
}

// Send batch notifications (admin)
exports.sendBatchNotification = async (req, res) => {
    try {
        const { userIds, type, title, message, actionUrl } = req.body;
        
        const notifications = userIds.map(userId => ({
            userId,
            type,
            title,
            message,
            actionUrl,
            icon: getIconForType(type),
            priority: getPriorityForType(type)
        }));
        
        await UserNotification.insertMany(notifications);
        
        res.json({
            message: `${notifications.length} notifications sent`,
            count: notifications.length
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

module.exports = exports;
