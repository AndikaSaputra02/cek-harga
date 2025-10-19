import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function OptionScreen({ onClose, buttonPosition, onSelectMode, onImport, onExport }) {
  const handleImport = () => {
    console.log("Import dipilih");
    onImport();
    onClose();
  };

  const handleExport = () => {
    console.log("Export dipilih");
    onExport();
    onClose();
  };

  const handleSelect = () => {
    console.log("Mode Pilih aktif");
    onSelectMode();
    onClose();
  };

  return (
    <View style={styles.overlay}>
      <TouchableOpacity 
        style={styles.background} 
        onPress={onClose} 
        activeOpacity={1}
      />
      
      <View style={[styles.cardContainer, { top: buttonPosition.y, right: 16 }]}>
        <View style={styles.card}>
          <TouchableOpacity style={styles.optionItem} onPress={handleImport}>
            <Ionicons name="download-outline" size={18} color="#333" />
            <Text style={styles.optionText}>Import</Text>
          </TouchableOpacity>

          <View style={styles.separator} />

          <TouchableOpacity style={styles.optionItem} onPress={handleExport}>
            <Ionicons name="share-outline" size={18} color="#333" />
            <Text style={styles.optionText}>Export</Text>
          </TouchableOpacity>

          <View style={styles.separator} />

          <TouchableOpacity style={styles.optionItem} onPress={handleSelect}>
            <Ionicons name="checkmark-circle-outline" size={18} color="#333" />
            <Text style={styles.optionText}>Pilih</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "transparent",
  },
  background: {
    flex: 1,
  },
  cardContainer: {
    position: 'absolute',
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 140,
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  optionText: {
    fontSize: 14,
    color: "#333",
    fontWeight: "500",
  },
  separator: {
    height: 1,
    backgroundColor: "#f0f0f0",
    marginHorizontal: 8,
  },
});