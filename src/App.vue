<script setup>
import AppLayout from '@/components/layout/AppLayout.vue'
import ConfirmModal from '@/components/ui/ConfirmModal.vue'
</script>

<template>
  <AppLayout>
    <RouterView />
  </AppLayout>
  <ConfirmModal />
</template>