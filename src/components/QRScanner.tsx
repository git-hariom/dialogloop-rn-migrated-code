import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';

import { CodeScanner } from 'react-native-vision-camera-barcode-scanner';

type QRScannerProps = {
  onBarcodeScanned: (barcodes: any[]) => void;
  onClose: () => void;
  visible?: boolean;
  langStrings: any;
};

const QRScanner = ({
  onBarcodeScanned,
  onClose,
  visible,
  langStrings,
}: QRScannerProps) => {
  const device = useCameraDevice('back');
  const {
    hasPermission,
    requestPermission,
  } = useCameraPermission();

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const granted = await requestPermission();
        if (!granted) {
          Linking.openSettings();
        }

      } catch (error) {
        console.error('Permission request error:', error);
        return false;
      }
    }
    if (!hasPermission) getCameraPermission();
  }, []);

  if (!device || !hasPermission) {
    return (
      <></>
    );
  }

  return (
    <Modal
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text
            style={styles.title}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {langStrings?.SCAN_QR_CODE_MESSAGE || 'Scan QR Code to continue'}
          </Text>

          <TouchableOpacity onPress={onClose}>
            <Image
              source={require('../../assets/images/close.png')}
              style={{ width: 30, height: 30 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>

        <View style={styles.cameraContainer}>
          <CodeScanner
            style={StyleSheet.absoluteFill}
            isActive={visible}
            barcodeFormats={['qr-code']}
            onBarcodeScanned={onBarcodeScanned}
            onError={error => {
              console.error('QR Scanner Error:', error);
            }}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'black',
    //TODO:
  },

  header: {
    height: 60,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'white',
  },

  title: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    minWidth: 0,
  },

  close: {
    fontSize: 32,
    fontWeight: '700',
  },

  cameraContainer: {
    flex: 1,
  },

  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 20,
  },

  message: {
    fontSize: 16,
    textAlign: 'center',
  },

  button: {
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: 'black',
    borderRadius: 8,
  },

  buttonText: {
    color: 'white',
  },

  closeButton: {
    marginTop: 20,
    padding: 10,
  },
});

export default QRScanner;