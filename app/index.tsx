import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Image, ScrollView, SafeAreaView, Platform, StatusBar } from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import io from 'socket.io-client';
import * as Speech from 'expo-speech';

// Theme - Matching Electron App
const THEME = {
    bg: '#121212',
    surface: '#1e1e1e',
    primary: '#bb86fc',
    secondary: '#03dac6',
    text: '#e0e0e0',
    border: '#333333',
    error: '#cf6679'
};

export default function App() {
    const [ipAddress, setIpAddress] = useState('192.168.1.100');
    const [connected, setConnected] = useState(false);
    const [socket, setSocket] = useState<any>(null);
    const [detection, setDetection] = useState<any>(null);
    const [log, setLog] = useState("Ready to connect");
    const [isSpeaking, setIsSpeaking] = useState(false);

    const socketRef = useRef<any>(null);

    useEffect(() => {
        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
    }, []);

    const connectToServer = () => {
        if (socketRef.current) {
            socketRef.current.disconnect();
        }

        setLog(`Connecting to http://${ipAddress}:3000...`);

        // Validate IP
        if (!ipAddress) {
            setLog("Please enter a valid IP");
            return;
        }

        const newSocket = io(`http://${ipAddress}:3000`, {
            transports: ['websocket'], // Force WebSocket
            reconnection: false
        });

        newSocket.on('connect', () => {
            setConnected(true);
            setLog("Connected to Electron Server!");
        });

        newSocket.on('connect_error', (err) => {
            console.log('Connection Error:', err);
            setLog(`Connection Error: ${err.message}`);
            setConnected(false);
        });

        newSocket.on('disconnect', () => {
            setConnected(false);
            setLog("Disconnected from server");
        });

        newSocket.on('object-detected', (data: any) => {
            console.log("Received detection:", data.className);
            setDetection(data);
            if (data.description) {
                speakDescription(data.description);
            }
        });

        socketRef.current = newSocket;
        setSocket(newSocket);
    };

    const disconnect = () => {
        if (socketRef.current) {
            socketRef.current.disconnect();
        }
        setConnected(false);
        setLog("Disconnected manually");
        setDetection(null);
    };

    const speakDescription = async (text: string) => {
        try {
            const parsing = await Speech.isSpeakingAsync();
            if (parsing) {
                // Optionally stop previous? checking flag
            }

            // Stop previous
            await Speech.stop();

            setIsSpeaking(true);
            Speech.speak(text, {
                language: 'en',
                pitch: 1.0,
                rate: 0.9,
                onDone: () => setIsSpeaking(false),
                onStopped: () => setIsSpeaking(false),
                onError: () => setIsSpeaking(false)
            });
        } catch (e) {
            console.error("Speech error", e);
        }
    };

    return (
        <SafeAreaView style={styles.container}>
            <ExpoStatusBar style="light" />
            <View style={styles.header}>
                <Text style={styles.title}>Object Detect Mobile</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* Connection Card */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Connection</Text>
                    <View style={styles.inputRow}>
                        <TextInput
                            style={[styles.input, connected && styles.inputDisabled]}
                            value={ipAddress}
                            onChangeText={setIpAddress}
                            placeholder="192.168.X.X"
                            placeholderTextColor="#666"
                            editable={!connected}
                            keyboardType="numeric"
                        />
                    </View>

                    <View style={styles.buttonRow}>
                        {!connected ? (
                            <TouchableOpacity style={styles.btnPrimary} onPress={connectToServer}>
                                <Text style={styles.btnTextBlack}>Connect</Text>
                            </TouchableOpacity>
                        ) : (
                            <TouchableOpacity style={styles.btnError} onPress={disconnect}>
                                <Text style={styles.btnTextBlack}>Disconnect</Text>
                            </TouchableOpacity>
                        )}
                    </View>

                    <Text style={styles.logText}>{log}</Text>
                </View>

                {/* Detection Card */}
                {detection ? (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Live Detection</Text>

                        <View style={styles.imageWrapper}>
                            {/* Base64 Image */}
                            <Image
                                source={{ uri: detection.image }}
                                style={styles.detectionImage}
                                resizeMode="cover"
                            />
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{detection.className}</Text>
                            </View>
                        </View>

                        <View style={styles.infoSection}>
                            <Text style={styles.label}>{detection.className}</Text>
                            <Text style={styles.description}>{detection.description}</Text>
                        </View>
                    </View>
                ) : (
                    <View style={[styles.card, styles.emptyState]}>
                        <Text style={styles.emptyText}>Waiting for detection...</Text>
                        <Text style={styles.emptySubText}>Point the Electron app camera at an object</Text>
                    </View>
                )}

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.bg,
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    },
    header: {
        padding: 16,
        backgroundColor: THEME.surface,
        borderBottomWidth: 1,
        borderBottomColor: THEME.border,
        alignItems: 'center'
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: THEME.primary,
    },
    content: {
        padding: 16,
    },
    card: {
        backgroundColor: THEME.surface,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: THEME.border,
    },
    cardTitle: {
        color: '#888',
        fontSize: 12,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 12,
    },
    inputRow: {
        marginBottom: 12,
    },
    input: {
        backgroundColor: '#2c2c2c',
        color: '#fff',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: THEME.border,
        fontSize: 16,
    },
    inputDisabled: {
        opacity: 0.7,
        backgroundColor: '#252525',
    },
    buttonRow: {
        flexDirection: 'row',
        gap: 10,
        marginBottom: 8,
    },
    btnPrimary: {
        backgroundColor: THEME.secondary,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        flex: 1,
    },
    btnError: {
        backgroundColor: THEME.error,
        padding: 12,
        borderRadius: 8,
        alignItems: 'center',
        flex: 1,
    },
    btnTextBlack: {
        color: '#000',
        fontWeight: '600',
        fontSize: 16,
    },
    logText: {
        color: '#666',
        fontSize: 12,
        marginTop: 4,
        textAlign: 'center'
    },
    imageWrapper: {
        width: '100%',
        height: 250,
        backgroundColor: '#000',
        borderRadius: 8,
        overflow: 'hidden',
        marginBottom: 16,
        position: 'relative',
        borderWidth: 1,
        borderColor: THEME.secondary
    },
    detectionImage: {
        width: '100%',
        height: '100%',
    },
    badge: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: THEME.secondary,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    badgeText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 12,
    },
    infoSection: {
        alignItems: 'center',
    },
    label: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 8,
    },
    description: {
        fontSize: 16,
        color: '#ccc',
        textAlign: 'center',
        lineHeight: 22,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 200,
        borderStyle: 'dashed',
    },
    emptyText: {
        color: '#666',
        fontSize: 18,
        fontWeight: '500',
        marginBottom: 8,
    },
    emptySubText: {
        color: '#444',
        fontSize: 14,
    }
});
