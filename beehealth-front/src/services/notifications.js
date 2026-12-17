import { Client } from '@stomp/stompjs';

export function connectToAlerts(onAlert, onHiveUpdate) {
    const client = new Client({
        brokerURL: 'ws://localhost:8080/ws',
        reconnectDelay: 5000,

        onConnect: () => {
            console.log('[WS] Conectat');

            if (onAlert) {
                client.subscribe('/user/queue/alerts', (message) => {
                    try {
                        onAlert(JSON.parse(message.body));
                    } catch (error) {
                        console.error('Mesaj de alertă invalid:', error);
                    }
                });
            }

            if (onHiveUpdate) {
                client.subscribe('/user/queue/hive-updates', (message) => {
                    try {
                        onHiveUpdate(JSON.parse(message.body));
                    } catch (error) {
                        console.error('Mesaj de actualizare stup invalid:', error);
                    }
                });
            }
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