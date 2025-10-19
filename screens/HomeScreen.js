import React, { useState, useRef, useEffect } from "react";
import { View, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, Modal, Image, Alert, ActivityIndicator, Platform, BackHandler, Dimensions, ScrollView } from "react-native";
import { Ionicons, MaterialIcons, MaterialCommunityIcons, FontAwesome } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import AddProductScreen from "./AddProductScreen";
import OptionScreen from "./OptionScreen";
import { useNavigation } from "@react-navigation/native";

export default function HomeScreen() {
  const navigation = useNavigation();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [showAdd, setShowAdd] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  // positions for category button & search container
  const [categoryButtonPosition, setCategoryButtonPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [searchContainerPosition, setSearchContainerPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });

  const [optionButtonPosition, setOptionButtonPosition] = useState({ x: 0, y: 0 });
  const [productsData, setProductsData] = useState([]);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedItems, setSelectedItems] = useState([]);
  const [showExportModal, setShowExportModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  const optionButtonRef = useRef(null);
  const categoryButtonRef = useRef(null);
  const searchContainerRef = useRef(null);
  const dropdownScrollViewRef = useRef(null);

  // screen width (may be useful for clamping)
  const screenWidth = Dimensions.get("window").width;
  const screenHeight = Dimensions.get("window").height;

  // BACK BUTTON HANDLER (Android)
  useEffect(() => {
    const handleBackPress = () => {
      if (showCategoryDropdown) {
        setShowCategoryDropdown(false);
        return true;
      }
      if (showExportModal && !exporting) {
        setShowExportModal(false);
        return true;
      }
      if (showAdd) {
        setShowAdd(false);
        return true;
      }
      if (showOptions) {
        setShowOptions(false);
        return true;
      }
      if (selectMode) {
        setSelectMode(false);
        setSelectedItems([]);
        return true;
      }
      return false; // allow default behavior (exit) if nothing to close
    };

    const backHandler = BackHandler.addEventListener("hardwareBackPress", handleBackPress);
    return () => backHandler.remove();
  }, [showCategoryDropdown, showAdd, showOptions, showExportModal, selectMode, exporting]);

  // measure category button geometry
  const measureCategoryButton = (cb) => {
    if (categoryButtonRef.current && categoryButtonRef.current.measure) {
      // measure gives fx, fy, width, height, px, py
      categoryButtonRef.current.measure((fx, fy, width, height, px, py) => {
        setCategoryButtonPosition({ x: px, y: py + height, width, height });
        if (typeof cb === "function") cb({ x: px, y: py + height, width, height, fx, fy, py });
      });
    } else if (typeof cb === "function") cb(null);
  };

  // measure search container geometry
  const measureSearchContainer = (cb) => {
    if (searchContainerRef.current && searchContainerRef.current.measure) {
      searchContainerRef.current.measure((fx, fy, width, height, px, py) => {
        setSearchContainerPosition({ x: px, y: py, width, height });
        if (typeof cb === "function") cb({ x: px, y: py, width, height, fx, fy });
      });
    } else if (typeof cb === "function") cb(null);
  };

  // ketika user menekan tombol kategori, ukur posisi dan tampilkan dropdown
  const toggleCategoryDropdown = () => {
    // ukur kedua elemen dulu
    requestAnimationFrame(() => {
      measureSearchContainer();
      measureCategoryButton();
      setShowCategoryDropdown((prev) => !prev);
    });
  };

  // fungsi normalisasi & format kategori
  const normalizeCategory = (category) => {
    if (!category) return "";
    return category.trim().toLowerCase();
  };
  const formatCategoryDisplay = (category) => {
    if (!category) return "";
    return category.charAt(0).toUpperCase() + category.slice(1);
  };

  // load products
  const loadProducts = async () => {
    try {
      const storedProducts = await AsyncStorage.getItem("products");
      if (storedProducts) {
        const productsArray = JSON.parse(storedProducts);
        const normalizedProducts = productsArray.map((product) => ({
          ...product,
          normalizedCategory: normalizeCategory(product.category),
        }));
        normalizedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setProductsData(normalizedProducts);
      } else setProductsData([]);
    } catch (error) {
      console.error("Gagal mengambil data produk:", error);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const formatRupiah = (number) => (!number ? "0" : number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "."));

  const categories = ["Semua", ...Array.from(new Set(productsData.map((p) => p.normalizedCategory)))].map((cat) => (cat === "Semua" ? "Semua" : formatCategoryDisplay(cat)));

  const filtered = productsData.filter((item) => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchCategory = selectedCategory === "Semua" || normalizeCategory(item.category) === normalizeCategory(selectedCategory);
    return matchSearch && matchCategory;
  });

  // EXPORT / IMPORT / SELECT MODE functions (sama seperti sebelumnya)
  const handleExport = async () => {
    setExporting(true);
    try {
      const productsToExport = selectMode && selectedItems.length > 0 ? productsData.filter((product) => selectedItems.includes(product.id)) : productsData;
      if (productsToExport.length === 0) {
        Alert.alert("Info", "Tidak ada data untuk diexport");
        setExporting(false);
        return;
      }
      const exportData = {
        exportedAt: new Date().toISOString(),
        totalItems: productsToExport.length,
        products: productsToExport,
      };
      const fileName = `data_produk_${new Date().toLocaleDateString("id-ID").replace(/\//g, "-")}.json`;
      const tempUri = `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(tempUri, JSON.stringify(exportData, null, 2));

      if (Platform.OS === "android") {
        const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
        if (!permissions.granted) throw new Error("Izin penyimpanan ditolak");

        const base64 = await FileSystem.readAsStringAsync(tempUri, { encoding: FileSystem.EncodingType.Base64 });

        const newUri = await FileSystem.StorageAccessFramework.createFileAsync(permissions.directoryUri, fileName, "application/json");
        await FileSystem.writeAsStringAsync(newUri, base64, { encoding: FileSystem.EncodingType.Base64 });

        Alert.alert("Sukses", `File berhasil disimpan sebagai ${fileName}`);
      } else {
        await Sharing.shareAsync(tempUri);
      }

      setShowExportModal(false);
      if (selectMode) {
        setSelectMode(false);
        setSelectedItems([]);
      }
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", "Gagal menyimpan file: " + error.message);
    } finally {
      setExporting(false);
    }
  };

  const handleImport = async () => {
    setImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "application/json", copyToCacheDirectory: true });
      if (result.canceled) {
        setImporting(false);
        return;
      }
      if (!result.assets || result.assets.length === 0) {
        Alert.alert("Error", "Tidak ada file yang dipilih");
        setImporting(false);
        return;
      }
      const fileUri = result.assets[0].uri;
      const fileContent = await FileSystem.readAsStringAsync(fileUri);
      const importedData = JSON.parse(fileContent);

      if (!importedData.products || !Array.isArray(importedData.products)) {
        Alert.alert("Error", "Format file tidak valid. Pastikan file berasal dari export aplikasi ini.");
        setImporting(false);
        return;
      }

      const validProducts = importedData.products.filter((product) => product.id && product.name && product.price !== undefined);
      if (validProducts.length === 0) {
        Alert.alert("Error", "Tidak ada data produk yang valid dalam file");
        setImporting(false);
        return;
      }

      const existingProducts = await AsyncStorage.getItem("products");
      const existingArray = existingProducts ? JSON.parse(existingProducts) : [];

      const mergedProducts = [...existingArray];
      let addedCount = 0;
      validProducts.forEach((newProduct) => {
        const existingIndex = mergedProducts.findIndex((p) => p.id === newProduct.id);
        if (existingIndex === -1) {
          mergedProducts.push(newProduct);
          addedCount++;
        }
      });

      await AsyncStorage.setItem("products", JSON.stringify(mergedProducts));
      await loadProducts();

      if (addedCount > 0) {
        Alert.alert("Sukses", `Berhasil mengimport ${addedCount} item baru dari total ${validProducts.length} item dalam file`);
      } else {
        Alert.alert("Info", "Tidak ada data baru yang diimport. Semua data sudah ada dalam aplikasi.");
      }
    } catch (error) {
      console.error("Import error:", error);
      Alert.alert("Error", "Gagal mengimport data");
    } finally {
      setImporting(false);
    }
  };

  // option button press (mengukur pos)
  const handleOptionPress = () => {
    if (optionButtonRef.current && optionButtonRef.current.measure) {
      optionButtonRef.current.measure((fx, fy, width, height, px, py) => {
        setOptionButtonPosition({ x: px, y: py + height });
      });
    }
    setShowOptions(true);
  };

  const handleSelectMode = () => {
    setSelectMode(true);
    setSelectedItems([]);
  };

  const toggleSelectItem = (id) => {
    if (selectedItems.includes(id)) setSelectedItems(selectedItems.filter((itemId) => itemId !== id));
    else setSelectedItems([...selectedItems, id]);
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === filtered.length) setSelectedItems([]);
    else setSelectedItems(filtered.map((item) => item.id));
  };

  const handleCancelSelectMode = () => {
    setSelectMode(false);
    setSelectedItems([]);
  };

  const handleDeleteSelected = async () => {
    const newProducts = productsData.filter((p) => !selectedItems.includes(p.id));
    setProductsData(newProducts);
    setSelectedItems([]);
    setSelectMode(false);
    await AsyncStorage.setItem("products", JSON.stringify(newProducts));
  };

  const confirmDeleteSelected = () => {
    if (selectedItems.length === 0) return;
    Alert.alert("Konfirmasi Hapus", `Apakah Anda yakin ingin menghapus ${selectedItems.length} item terpilih?`, [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: handleDeleteSelected },
    ]);
  };

  const confirmExportSelected = () => {
    const productsToExport = selectMode && selectedItems.length > 0 ? productsData.filter((product) => selectedItems.includes(product.id)) : productsData;
    if (productsToExport.length === 0) {
      Alert.alert("Info", "Tidak ada data untuk diexport");
      return;
    }
    setShowExportModal(true);
    setExportSuccess(false);
  };

  // render item (dibungkus untuk menutup dropdown saat terbuka)
  const renderItem = ({ item }) => (
    <TouchableOpacity
      activeOpacity={1}
      onPress={() => {
        if (showCategoryDropdown) {
          setShowCategoryDropdown(false);
          return;
        }
      }}
    >
      <View style={styles.productCard}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={styles.productImage} />
        ) : (
          <View style={[styles.productImage, { justifyContent: "center", alignItems: "center" }]}>
            <Ionicons name="image-outline" size={28} color="#ccc" />
          </View>
        )}
        <View style={styles.productInfo}>
          <Text style={styles.productName}>{item.name}</Text>
          <Text style={styles.productCategory}>{formatCategoryDisplay(item.category)}</Text>
          <Text style={styles.productPrice}>Rp {formatRupiah(item.price)}</Text>
        </View>

        {selectMode ? (
          <TouchableOpacity
            onPress={() => {
              if (showCategoryDropdown) {
                setShowCategoryDropdown(false);
                return;
              }
              toggleSelectItem(item.id);
            }}
            style={{ marginRight: 8 }}
          >
            <Ionicons name={selectedItems.includes(item.id) ? "checkbox" : "square-outline"} size={24} color="#333" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.detailButton}
            onPress={() => {
              if (showCategoryDropdown) {
                setShowCategoryDropdown(false);
                return;
              }
              navigation.navigate("DetailProduct", { product: item });
            }}
          >
            <Text style={styles.detailButtonText}>Detail</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  // compute dropdown left & width based on measured positions
  const computeDropdownStyle = () => {
    // fallback to default width if measurements not available
    const left = searchContainerPosition.x || 16; // default paddingHorizontal from header
    // right edge = categoryButton x + width
    const rightEdge = categoryButtonPosition.x ? categoryButtonPosition.x + categoryButtonPosition.width : screenWidth - 16;
    let width = rightEdge - left;
    if (width <= 0 || !left) {
      width = Math.min(220, screenWidth - 32);
    }
    // clamp
    if (left + width > screenWidth - 8) {
      width = screenWidth - left - 8;
    }
    // top: use measured top if available, else below header
    const top = categoryButtonPosition.y || searchContainerPosition.y + (searchContainerPosition.height || 42);

    // Calculate available space below dropdown
    const availableSpaceBelow = screenHeight - top - 20;
    const maxHeight = Math.min(280, availableSpaceBelow);

    return { left, top, width, maxHeight };
  };

  const dropdownStylePosition = computeDropdownStyle();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {/* HEADER ATAS */}
        <View style={styles.headerTop}>
          <View style={styles.leftGroup}>
            <FontAwesome name="smile-o" size={24} color="#000" style={styles.smileIcon} />
            {!selectMode && <Text style={styles.headerTitle}>Daftar Harga Barang</Text>}
          </View>

          <View style={styles.rightGroup}>
            {selectMode ? (
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {selectedItems.length > 0 && (
                  <TouchableOpacity onPress={confirmDeleteSelected} style={{ marginRight: 20 }}>
                    <MaterialIcons name="delete-outline" size={28} color="#FF3B30" />
                  </TouchableOpacity>
                )}
                {selectedItems.length > 0 && (
                  <TouchableOpacity onPress={confirmExportSelected} style={{ marginRight: 20 }}>
                    <MaterialIcons name="ios-share" size={28} color="#007AFF" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={toggleSelectAll} style={{ marginRight: 12 }}>
                  <Text style={{ color: "#555", fontWeight: "600" }}>{selectedItems.length === filtered.length ? "Batalkan Pilih" : "Pilih Semua"}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleCancelSelectMode} style={{ marginRight: 12 }}>
                  <Text style={{ color: "#555", fontWeight: "900" }}>Kembali</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <TouchableOpacity style={styles.icon} onPress={() => setShowAdd(true)}>
                  <MaterialCommunityIcons name="pen-plus" size={24} color="#000" />
                </TouchableOpacity>
                <TouchableOpacity ref={optionButtonRef} onPress={handleOptionPress}>
                  <MaterialIcons name="more-vert" size={28} color="#000" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        {/* SEARCH + CATEGORY */}
        <View style={styles.searchCategoryContainer}>
          <View
            ref={searchContainerRef}
            style={styles.searchContainer}
            onLayout={() => {
              // optional: we measure when opening dropdown
            }}
          >
            <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
            <TextInput placeholder="Cari..." value={search} onChangeText={setSearch} style={styles.searchInput} placeholderTextColor="#999" />
          </View>

          <TouchableOpacity ref={categoryButtonRef} style={styles.categoryButtonDropdown} onPress={toggleCategoryDropdown} activeOpacity={0.8}>
            <Text style={styles.categoryButtonDropdownText}>{selectedCategory}</Text>
            <Ionicons name={showCategoryDropdown ? "chevron-up" : "chevron-down"} size={20} color="#555" />
          </TouchableOpacity>
        </View>

        {/* CATEGORY DROPDOWN WITH BACKDROP - FIXED SCROLL */}
        <Modal visible={showCategoryDropdown} transparent={true} animationType="fade" onRequestClose={() => setShowCategoryDropdown(false)}>
          <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
            {/* overlay to capture taps outside dropdown */}
            <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={() => setShowCategoryDropdown(false)} />
            <View
              style={[
                styles.dropdownContainer,
                {
                  position: "absolute",
                  left: dropdownStylePosition.left,
                  top: dropdownStylePosition.top - 30,
                  width: dropdownStylePosition.width,
                  height: 200, // JANGAN LUPA TAMBAHKAN height
                },
              ]}
              pointerEvents="auto"
            >
              <ScrollView ref={dropdownScrollViewRef} style={{ flex: 1 }} showsVerticalScrollIndicator={true} nestedScrollEnabled={true}>
                {categories.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={styles.dropdownItem}
                    onPress={() => {
                      setSelectedCategory(item);
                      setShowCategoryDropdown(false);
                    }}
                    activeOpacity={0.6}
                  >
                    <Text style={styles.dropdownItemText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>

      {/* LIST */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Catatan belum ada,</Text>
            <Text style={styles.emptyText}>
              tekan icon <MaterialCommunityIcons name="pen-plus" size={15} color="#000" /> untuk menambahkan.
            </Text>
          </View>
        }
      />

      {/* MODAL ADD */}
      <Modal visible={showAdd} animationType="fade" transparent onRequestClose={() => setShowAdd(false)}>
        <AddProductScreen onClose={() => setShowAdd(false)} onProductAdded={loadProducts} />
      </Modal>

      {/* MODAL OPTIONS */}
      <Modal visible={showOptions} animationType="fade" transparent onRequestClose={() => setShowOptions(false)}>
        <OptionScreen onClose={() => setShowOptions(false)} buttonPosition={optionButtonPosition} onSelectMode={handleSelectMode} onImport={handleImport} onExport={confirmExportSelected} />
      </Modal>

      {/* MODAL EXPORT CONFIRMATION */}
      <Modal visible={showExportModal} animationType="fade" transparent onRequestClose={() => !exporting && setShowExportModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.exportModal}>
            <View style={styles.exportHeader}>
              <Ionicons name="share-outline" size={24} color="#333" />
              <Text style={styles.exportTitle}>Export Data</Text>
            </View>

            <Text style={styles.exportText}>{selectMode && selectedItems.length > 0 ? `Export ${selectedItems.length} item terpilih?` : `Export semua ${productsData.length} item?`}</Text>

            <View style={styles.exportButtons}>
              <TouchableOpacity style={[styles.exportButton, styles.cancelButton]} onPress={() => setShowExportModal(false)} disabled={exporting}>
                <Text style={styles.cancelButtonText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.exportButton, styles.confirmButton]} onPress={handleExport} disabled={exporting}>
                {exporting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.confirmButtonText}>Export</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* LOADING INDICATOR FOR IMPORT */}
      {importing && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#FFD700" />
            <Text style={styles.loadingText}>Mengimport data...</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5" },
  header: {
    backgroundColor: "#FFE95C",
    paddingTop: 40,
    paddingHorizontal: 16,
    paddingBottom: 12,
    position: "relative",
    zIndex: 1,
  },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  leftGroup: { flexDirection: "row", alignItems: "center" },
  headerTitle: { fontSize: 18, fontWeight: "bold", marginLeft: 10 },
  rightGroup: { flexDirection: "row", alignItems: "center" },
  icon: { marginRight: 12 },
  smileIcon: { marginRight: 12, opacity: 0.8 },

  searchCategoryContainer: { flexDirection: "row", alignItems: "center", marginTop: 10, gap: 10 },
  searchContainer: { flex: 1, flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderRadius: 25, paddingHorizontal: 12, borderWidth: 1, borderColor: "#ccc", height: 42 },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 42, color: "#333", fontSize: 14, paddingRight: 8 },
  categoryButtonDropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFD700",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    minWidth: 120,
  },
  categoryButtonDropdownText: { fontWeight: "600", color: "#333", fontSize: 14 },

  dropdownContainer: {
    position: "absolute",
    height: 200,
    zIndex: 9999,
    elevation: 20,
    backgroundColor: "white",
    borderRadius: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 6,
  },
  dropdownScrollView: {
    flex: 1,
  },
  dropdownItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  dropdownItemText: { fontSize: 14, color: "#333" },

  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 10,
    marginTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  productImage: { width: 60, height: 60, borderRadius: 8, marginRight: 10, backgroundColor: "#eee" },
  productInfo: { flex: 1 },
  productName: { fontWeight: "600", fontSize: 14 },
  productCategory: { fontSize: 12, color: "#777", marginTop: 2 },
  productPrice: { fontWeight: "700", color: "#000", marginTop: 4 },
  detailButton: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: "#FFD700", borderRadius: 20 },
  detailButtonText: { fontSize: 12, fontWeight: "600", color: "#333" },

  emptyContainer: { alignItems: "center", marginTop: 50 },
  emptyText: { fontSize: 13, color: "#555", textAlign: "center", marginTop: 2 },

  // Export Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  exportModal: {
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    width: "100%",
    maxWidth: 300,
  },
  exportHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  exportTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 10,
    color: "#333",
  },
  exportText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
    textAlign: "center",
  },
  exportButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  exportButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: "#f0f0f0",
  },
  confirmButton: {
    backgroundColor: "#007AFF",
  },
  cancelButtonText: {
    color: "#333",
    fontWeight: "600",
  },
  confirmButtonText: {
    color: "white",
    fontWeight: "600",
  },

  // Loading Styles
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
    color: "#333",
  },
});
