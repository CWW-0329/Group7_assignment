// Screen used to demonstrate cloud connectivity.
// It shows the connection status and sync summary.
// Sync Local Changes to Cloud updates the server database based on local SQLite changes.
// Download Notes from Cloud retrieves cloud notes and merges them into local SQLite.

import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {
  getAllNotes,
  getDeletedCloudNoteIds,
  getUnsyncedNotes,
  insertDownloadedNote,
  markUploadedNotesAsSynced,
  removeDeletedCloudNoteId,
} from '../database/db-service';
import {
  checkCloudConnection,
  deleteCloudNote,
  downloadNotesFromCloud,
  uploadNotesToCloud,
} from '../services/cloud-service';
import AppButton from '../components/AppButton';

const CloudSyncScreen = () => {
  const [serverStatus, setServerStatus] = useState('Not checked');
  const [localNoteCount, setLocalNoteCount] = useState(0);
  const [unsyncedNoteCount, setUnsyncedNoteCount] = useState(0);
  const [lastSyncResult, setLastSyncResult] = useState('No sync has been performed yet.');
  const [lastDownloadResult, setLastDownloadResult] = useState('No download has been performed yet.');

  // Count notes saved in local SQLite and count notes that still need upload/update.
  const refreshLocalSummary = async () => {
    const localNotes = await getAllNotes('', 'ALL');
    const unsyncedNotes = await getUnsyncedNotes();

    setLocalNoteCount(localNotes.length);
    setUnsyncedNoteCount(unsyncedNotes.length);
  };

  // GET /testing
  // Check whether the Node.js API server is running.
  const testConnection = async (showAlert: boolean = true) => {
    try {
      const result = await checkCloudConnection();
      const message = result.message || 'Server is online.';
      setServerStatus(message);

      if (showAlert) {
        Alert.alert('Server Status', message);
      }
    } catch (error: any) {
      const message = error.message || 'Server is offline.';
      setServerStatus(message);

      if (showAlert) {
        Alert.alert('Cloud Error', message);
      }
    }
  };

  useEffect(() => {
    refreshLocalSummary();
    testConnection(false);
  }, []);

  // Refresh the numbers every time user opens this screen.
  useFocusEffect(
    useCallback(() => {
      refreshLocalSummary();
    }, []),
  );

  // Sync local changes to the server database only.
  const syncLocalToCloud = async () => {
    try {
      setServerStatus('Syncing...');

      // Delete cloud notes that were deleted locally.
      const deletedCloudIds = await getDeletedCloudNoteIds();
      for (const cloudId of deletedCloudIds) {
        await deleteCloudNote(cloudId);
        await removeDeletedCloudNoteId(cloudId);
      }
      

      // Get local notes that are not synced to cloud yet. These include new notes and edited notes.
      const unsyncedNotes = await getUnsyncedNotes();

      // uploadNotesToCloud sends POST or PUT based on whether the note has a cloud_id.
      const uploadResponse = await uploadNotesToCloud(unsyncedNotes);

      // Mark the uploaded notes as synced in local SQLite, so they won't be uploaded again next time.
      await markUploadedNotesAsSynced(uploadResponse.notes || []);
      

      await refreshLocalSummary();
      setServerStatus('Server is online.');

      const message =
        `${deletedCloudIds.length} cloud note(s) deleted. ` +
        `${unsyncedNotes.length} local note(s) uploaded or updated.`;

      setLastSyncResult(`${new Date().toLocaleString()} - ${message}`);
      Alert.alert('Sync Completed', message);
    } 
    catch (error: any) 
    {
      const message = error.message || 'Sync failed.';
      setServerStatus(message);
      setLastSyncResult(`${new Date().toLocaleString()} - ${message}`);
      Alert.alert('Sync Failed', message);
    }
  };

  // Download notes from the server database into local SQLite.
  // This uses GET /notes.
  // Download is separated from Sync so user can decide when to retrieve cloud data.
  const downloadFromCloud = async () => {
    try {
      setServerStatus('Downloading...');

      const cloudNotes = await downloadNotesFromCloud();
      for (const note of cloudNotes) {
        await insertDownloadedNote(note);
      }

      await refreshLocalSummary();
      setServerStatus('Server is online.');

      const message = `${cloudNotes.length} cloud note(s) downloaded.`;
      setLastDownloadResult(`${new Date().toLocaleString()} - ${message}`);
      Alert.alert('Download Completed', message);
    } catch (error: any) {
      const message = error.message || 'Download failed.';
      setServerStatus(message);
      setLastDownloadResult(`${new Date().toLocaleString()} - ${message}`);
      Alert.alert('Download Failed', message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Cloud Sync</Text>
      <Text style={styles.description}>
        Sync updates the cloud database from local changes. Download retrieves notes from the cloud database.
      </Text>

      {/* Summary box. All result values use the same simple style. */}
      <View style={styles.infoBox}>
        <Text style={styles.infoLabel}>Server status</Text>
        <Text style={styles.infoValue}>{serverStatus}</Text>

        <Text style={styles.infoLabel}>Number of local notes</Text>
        <Text style={styles.infoValue}>{localNoteCount}</Text>

        <Text style={styles.infoLabel}>Number of unsynced notes</Text>
        <Text style={styles.infoValue}>{unsyncedNoteCount}</Text>

        <Text style={styles.infoLabel}>Last sync result</Text>
        <Text style={styles.infoValue}>{lastSyncResult}</Text>

        <Text style={styles.infoLabel}>Last download result</Text>
        <Text style={styles.infoValue}>{lastDownloadResult}</Text>
      </View>

      {/* Cloud action buttons. */}
      <View style={styles.buttonArea}>
        <AppButton title="Check Server Status" onPress={() => testConnection(true)} />
        <AppButton title="Sync Local Changes to Cloud" theme="success" onPress={syncLocalToCloud} />
        <AppButton title="Download Notes from Cloud" theme="light" onPress={downloadFromCloud} />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: '#111827',
    marginBottom: 6,
  },
  description: {
    color: '#4B5563',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 14,
  },
  infoBox: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  infoLabel: {
    color: '#374151',
    fontWeight: '800',
    marginTop: 10,
    marginBottom: 5,
  },
  infoValue: {
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 2,
  },
  buttonArea: {
    marginTop: 6,
  },
});

export default CloudSyncScreen;
