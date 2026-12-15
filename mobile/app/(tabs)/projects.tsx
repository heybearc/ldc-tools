import { StyleSheet, View } from 'react-native';
import { ProjectsPane } from '@/components/ProjectsPane';

export default function ProjectsScreen() {
  return (
    <View style={styles.screen}>
      <ProjectsPane />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f9fafb' },
});
