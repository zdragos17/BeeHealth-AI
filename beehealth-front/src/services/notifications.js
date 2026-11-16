import { Client } from '@stomp/stompjs';

export function connectToAlerts(onAlert) {
    const client = new Client({
        brokerURL: 'ws://localhost:8080/ws',
        reconnectDelay: 5000,

        onConnect: () => {
            client.subscribe('/user/queue/alerts', (message) => {
                try {
                    onAlert(JSON.parse(message.body));
                } catch (error) {
                    console.error('Mesaj de alertă invalid:', error);
                }
            });
        },

        onStompError: (frame) => {
            console.error('Eroare WebSocket:', frame.headers.message);
        },

        onWebSocketError: (error) => {
            console.error('Conexiunea WebSocket a eșuat:', error);
        }
    });

    client.activate();

    return () => {
        client.deactivate();
    };
}
