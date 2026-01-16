module.exports = (io) => {
    // Using a dedicated namespace for 'Discussion only' chat [cite: 10]
    const chatNamespace = io.of('/chat');

    chatNamespace.on('connection', (socket) => {
        // User joins Socket Chat Room based on Product ID [cite: 44]
        socket.on('join_discussion', (productId) => {
            socket.join(productId);
        });

        socket.on('send_message', ({ productId, sender, message }) => {
            // ANTI-FRAUD: No price change and No contact sharing [cite: 48]
            const containsContact = /\d{10}/.test(message);
            const containsPrice = /rs|price|cost|₹/i.test(message);

            if (containsContact || containsPrice) {
                // Emit specific error to the sender
                return socket.emit('chat_error', { 
                    msg: "Rules Violation: No price negotiation or contact sharing!" 
                });
            }

            // Message Broadcast to the specific room 
            // Standardizing event name to 'receive_message' to match frontend
            chatNamespace.to(productId).emit('receive_message', { 
                sender, 
                message,
                timestamp: new Date() 
            });
        });
    });
};