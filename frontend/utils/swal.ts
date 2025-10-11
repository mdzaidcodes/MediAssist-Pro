import Swal from 'sweetalert2'

// Green-themed SweetAlert2 configuration
const swalConfig = {
  confirmButtonColor: '#16a34a',
  cancelButtonColor: '#ef4444',
  background: '#f0fdf4',
  color: '#14532d',
}

export const showSuccess = (message: string, title: string = 'Success!') => {
  return Swal.fire({
    icon: 'success',
    title: title,
    text: message,
    ...swalConfig,
    timer: 3000,
    timerProgressBar: true,
  })
}

export const showError = (message: string, title: string = 'Error!') => {
  return Swal.fire({
    icon: 'error',
    title: title,
    text: message,
    ...swalConfig,
  })
}

export const showWarning = (message: string, title: string = 'Warning!') => {
  return Swal.fire({
    icon: 'warning',
    title: title,
    text: message,
    ...swalConfig,
  })
}

export const showInfo = (message: string, title: string = 'Info') => {
  return Swal.fire({
    icon: 'info',
    title: title,
    text: message,
    ...swalConfig,
  })
}

export const showLoading = (message: string = 'Processing...') => {
  return Swal.fire({
    title: message,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    ...swalConfig,
    didOpen: () => {
      Swal.showLoading()
    }
  })
}

export const showConfirm = (message: string, title: string = 'Are you sure?') => {
  return Swal.fire({
    icon: 'question',
    title: title,
    text: message,
    showCancelButton: true,
    confirmButtonText: 'Yes',
    cancelButtonText: 'No',
    ...swalConfig,
  })
}

export default Swal





